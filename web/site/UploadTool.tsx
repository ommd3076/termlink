import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  addRecent,
  checkPath,
  collectFromDataTransfer,
  describeError,
  duplicateKey,
  fromFileList,
  formatBytes,
  formatCaps,
  formatCountdown,
  loadRecent,
  readText,
  saveRecent,
  type CollectedFile,
  type Limits,
  type RecentDrop,
  type StatusLimits,
} from './toolLogic';
import './tool.css';

interface Status {
  uploads_open: boolean;
  level: 'ok' | 'warn' | 'brake';
  message?: string;
  turnstile_site_key: string;
  limits: StatusLimits;
  signed_in: boolean;
}

interface Staged {
  id: string;
  path: string;
  size: number;
  text?: string;
  error?: string;
}

interface Created {
  code: string;
  url: string;
  expires_at: number;
  delete_token?: string;
  commands: { powershell: string; sh: string; markdown: string };
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id: string) => void;
      remove: (id: string) => void;
    };
  }
}

let turnstileScript: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  turnstileScript ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(s);
  });
  return turnstileScript;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button type="button" className="copy-btn" aria-label={`Copy ${label}`} onClick={copy}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function Command({ label, text }: { label: string; text: string }) {
  return (
    <div className="tool-command">
      <p className="tool-command__label">{label}</p>
      <div className="command">
        <pre>
          <code>{text}</code>
        </pre>
        <CopyButton text={text} label={label} />
      </div>
    </div>
  );
}

function RecentList({
  drops,
  now,
  onDelete,
}: {
  drops: RecentDrop[];
  now: number;
  onDelete: (d: RecentDrop) => void;
}) {
  if (drops.length === 0) return null;
  return (
    <section className="recent" aria-labelledby="recent-title">
      <h3 id="recent-title">Your recent drops</h3>
      <ul className="recent__list">
        {drops.map((d) => (
          <li key={d.code} className="recent__row">
            <a className="mono" href={d.url}>
              {d.code}
            </a>
            <span className="recent__time">{formatCountdown(d.expires_at * 1000 - now)}</span>
            {d.delete_token ? (
              <button type="button" className="btn-link" onClick={() => onDelete(d)}>
                Delete now
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function UploadTool() {
  const [status, setStatus] = useState<Status | null>(null);
  const [statusDown, setStatusDown] = useState(false);
  const [mode, setMode] = useState<'files' | 'paste'>('files');
  const [staged, setStaged] = useState<Staged[]>([]);
  const [pasteName, setPasteName] = useState('paste.txt');
  const [pasteText, setPasteText] = useState('');
  const [dragging, setDragging] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [recent, setRecent] = useState<RecentDrop[]>([]);
  const [deleted, setDeleted] = useState(false);
  const [reading, setReading] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const now = useNow(30_000);

  useEffect(() => {
    setRecent(loadRecent(storage() ?? { getItem: () => null }));
    let cancelled = false;
    fetch('/api/status', { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as Status;
      })
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch(() => {
        if (!cancelled) setStatusDown(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    // The folder picker needs a non-standard attribute, so set it directly.
    folderInput.current?.setAttribute('webkitdirectory', '');
  }, []);

  const limits: Limits | null = status ? (status.signed_in ? status.limits.user : status.limits.guest) : null;
  const usable = !!status && status.uploads_open && !statusDown;
  const validStaged = staged.filter((s) => !s.error);
  const totalBytes = validStaged.reduce((n, s) => n + s.size, 0);
  const hasErrors = staged.some((s) => !!s.error);

  let limitProblem: string | null = null;
  if (limits) {
    if (validStaged.length > limits.max_files) {
      limitProblem = `This drop has ${validStaged.length} files. The limit is ${limits.max_files}.`;
    } else if (totalBytes > limits.max_bytes) {
      limitProblem = `This drop is ${formatBytes(totalBytes)}. The limit is ${formatBytes(limits.max_bytes)}.`;
    }
  }

  const canSubmit =
    usable && validStaged.length > 0 && !hasErrors && !limitProblem && !!token && !busy && !reading && !created;

  // Load the Turnstile widget only once the tool is used.
  const toolUsed = staged.length > 0 || pasteText.length > 0;
  useEffect(() => {
    if (!toolUsed || !status?.turnstile_site_key || !widgetRef.current || widgetId.current) return;
    let alive = true;
    loadTurnstile()
      .then(() => {
        if (!alive || !widgetRef.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(widgetRef.current, {
          sitekey: status.turnstile_site_key,
          theme: 'light',
          callback: (t: string) => setToken(t),
          'expired-callback': () => setToken(null),
          'error-callback': () => setToken(null),
        });
        setTurnstileReady(true);
      })
      .catch(() => setError('The security check could not load. Check your connection and try again.'));
    return () => {
      alive = false;
    };
  }, [toolUsed, status]);

  async function addFiles(collected: CollectedFile[]) {
    if (collected.length === 0) return;
    setReading(true);
    setError(null);
    const existing = new Set(staged.map((s) => duplicateKey(s.path)));
    const next: Staged[] = [];
    for (const c of collected) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const key = duplicateKey(c.path);
      if (existing.has(key)) {
        next.push({ id, path: c.path, size: c.file.size, error: 'A file with this path is already here.' });
        continue;
      }
      existing.add(key);
      const pathError = checkPath(c.path);
      if (pathError) {
        next.push({ id, path: c.path, size: c.file.size, error: pathError });
        continue;
      }
      const r = await readText(c.file);
      if (!r.ok) {
        next.push({
          id,
          path: c.path,
          size: c.file.size,
          error:
            r.reason === 'binary'
              ? 'Binary files are not supported. Only text files can be shared.'
              : 'Files over 1 MB are not accepted.',
        });
      } else {
        next.push({ id, path: c.path, size: r.size, text: r.text });
      }
    }
    setStaged((prev) => [...prev, ...next]);
    setReading(false);
  }

  async function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (!usable) return;
    await addFiles(await collectFromDataTransfer(e.dataTransfer));
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const list = fromFileList(e.target.files);
    e.target.value = '';
    await addFiles(list);
  }

  function addPaste() {
    const text = pasteText;
    const id = `${Date.now()}-paste`;
    const path = pasteName.trim() || 'paste.txt';
    const pathError = checkPath(path);
    const size = new TextEncoder().encode(text).byteLength;
    const dup = staged.some((s) => duplicateKey(s.path) === duplicateKey(path));
    setStaged((prev) => [
      ...prev,
      pathError || dup
        ? { id, path, size, error: dup ? 'A file with this path is already here.' : pathError ?? undefined }
        : size > 1024 * 1024
          ? { id, path, size, error: 'Files over 1 MB are not accepted.' }
          : { id, path, size, text },
    ]);
    setPasteText('');
  }

  function remove(id: string) {
    setStaged((prev) => prev.filter((s) => s.id !== id));
  }

  async function submit() {
    if (!canSubmit || !token) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/drops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          files: validStaged.map((s) => ({ path: s.path, content: s.text ?? '' })),
          turnstile_token: token,
        }),
      });
      const body = (await res.json().catch(() => null)) as Created & { error?: string; message?: string } | null;
      if (!res.ok || !body) {
        setError(describeError(res.status, body));
        return;
      }
      setCreated(body);
      setDeleted(false);
      const next = addRecent(recent, {
        code: body.code,
        url: body.url,
        title: validStaged[0]?.path ?? 'Drop',
        expires_at: body.expires_at,
        delete_token: body.delete_token,
      });
      setRecent(next);
      const s = storage();
      if (s) saveRecent(s, next);
      setStaged([]);
      setPasteText('');
    } catch {
      setError('Could not reach Termlink. Check your connection and try again.');
    } finally {
      setBusy(false);
      setToken(null);
      if (window.turnstile && widgetId.current) window.turnstile.reset(widgetId.current);
    }
  }

  async function deleteDrop(d: { code: string; delete_token?: string }) {
    if (!d.delete_token) return;
    try {
      const res = await fetch(`/api/drops/${encodeURIComponent(d.code)}`, {
        method: 'DELETE',
        headers: { 'X-Delete-Token': d.delete_token },
      });
      if (res.status !== 204 && !res.ok) {
        setError('The drop could not be deleted. It may already be gone.');
        return;
      }
    } catch {
      setError('Could not reach Termlink to delete the drop.');
      return;
    }
    const next = recent.filter((r) => r.code !== d.code);
    setRecent(next);
    const s = storage();
    if (s) saveRecent(s, next);
    if (created?.code === d.code) setDeleted(true);
  }

  // Result state: the code, three commands and the expiry countdown.
  if (created) {
    return (
      <div className="tool-result">
        <p className="tool-result__code mono" aria-label="Drop code">
          {created.code}
        </p>
        {deleted ? (
          <p className="tool-result__meta">This drop was deleted.</p>
        ) : (
          <p className="tool-result__meta">
            {formatCountdown(created.expires_at * 1000 - now)} · <a href={created.url}>Open the drop</a>
          </p>
        )}
        {deleted ? null : (
          <>
            <Command label="PowerShell" text={created.commands.powershell} />
            <Command label="macOS and Linux" text={created.commands.sh} />
            <Command label="Markdown for AI agents" text={created.commands.markdown} />
            <div className="tool-result__actions">
              {created.delete_token ? (
                <button type="button" className="btn" onClick={() => deleteDrop({ code: created.code, delete_token: created.delete_token })}>
                  Delete now
                </button>
              ) : null}
              <button type="button" className="btn btn--primary" onClick={() => setCreated(null)}>
                Create another
              </button>
            </div>
          </>
        )}
        <RecentList drops={recent} now={now} onDelete={deleteDrop} />
      </div>
    );
  }

  const capsText = limits ? formatCaps(limits) : statusDown ? '' : 'Loading limits';

  return (
    <div className="tool-form">
      {statusDown || (status && !status.uploads_open) ? (
        <p className="tool-banner" role="status">
          Uploads are unavailable right now.{status?.message ? ` ${status.message}` : ''}
        </p>
      ) : status?.level === 'warn' && status.message ? (
        <p className="tool-banner" role="status">
          {status.message}
        </p>
      ) : null}

      <div className="segmented" role="tablist" aria-label="Add content">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'files'}
          className="segmented__item"
          onClick={() => setMode('files')}
        >
          Files and folders
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'paste'}
          className="segmented__item"
          onClick={() => setMode('paste')}
        >
          Paste text
        </button>
      </div>

      {mode === 'files' ? (
        <div
          className={`dropzone${dragging ? ' dropzone--over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (usable) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <p className="dropzone__text">Drop files or a folder here.</p>
          <div className="dropzone__actions">
            <label className="btn">
              Choose files
              <input type="file" multiple hidden disabled={!usable} onChange={onPick} />
            </label>
            <label className="btn">
              Choose folder
              <input ref={folderInput} type="file" multiple hidden disabled={!usable} onChange={onPick} />
            </label>
          </div>
        </div>
      ) : (
        <div className="paste">
          <label className="field">
            <span>File name</span>
            <input
              type="text"
              className="mono"
              value={pasteName}
              onChange={(e) => setPasteName(e.target.value)}
              disabled={!usable}
            />
          </label>
          <label className="field">
            <span>Text</span>
            <textarea
              className="mono"
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              disabled={!usable}
            />
          </label>
          <button type="button" className="btn" onClick={addPaste} disabled={!usable || pasteText.length === 0}>
            Add text
          </button>
        </div>
      )}

      {staged.length > 0 ? (
        <ul className="file-list" aria-label="Files in this drop">
          {staged.map((s) => (
            <li key={s.id} className={`file-row${s.error ? ' file-row--error' : ''}`}>
              <span className="file-row__path mono">{s.path}</span>
              <span className="file-row__size mono">{formatBytes(s.size)}</span>
              {s.error ? <span className="file-row__error">{s.error}</span> : null}
              <button type="button" className="icon-btn" aria-label={`Remove ${s.path}`} onClick={() => remove(s.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="tool-caps">{capsText}</p>
      {limitProblem ? <p className="tool-error">{limitProblem}</p> : null}
      {hasErrors ? <p className="tool-error">Remove the files marked above to continue.</p> : null}

      <div ref={widgetRef} className="tool-turnstile" aria-label="Security check" />

      <div className="tool-submit">
        <button type="button" className="btn btn--primary" disabled={!canSubmit} onClick={submit}>
          {busy ? 'Creating link' : 'Create link'}
        </button>
        {!token && validStaged.length > 0 && turnstileReady ? (
          <span className="tool-caps">Complete the security check to continue.</span>
        ) : null}
      </div>
      {error ? (
        <p className="tool-error" role="alert">
          {error}
        </p>
      ) : null}

      <RecentList drops={recent} now={now} onDelete={deleteDrop} />
    </div>
  );
}
