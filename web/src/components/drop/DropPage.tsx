import { useEffect, useMemo, useState } from 'react';
import { CopyButton, writeClipboard } from '../CopyButton';
import { NotFound } from '../NotFound';
import { NewDropLink, PublicHeader } from '../PublicHeader';
import { describeExpiry } from '../../lib/countdown';
import { dropCommands } from '../../lib/dropCommands';
import { formatBytes } from '../../lib/format';
import { dropToMarkdown, markdownEntry } from '../../lib/markdown';
import { deleteDrop, getDrop, getMe, getMyDrops, PublicApiError } from '../../lib/publicApi';
import { loadRecent, saveRecent } from '../../../site/toolLogic';
import type { PublicDrop } from '../../lib/publicTypes';
import { DropCommands } from './DropCommands';
import { FileBrowser, FileViewer } from './FileBrowser';
import { ReportDialog } from './ReportDialog';
import './DropPage.css';

const EXPIRY_TICK_MS = 60_000;

type Load =
  | { state: 'loading' }
  | { state: 'ready'; drop: PublicDrop }
  | { state: 'missing' }
  | { state: 'error'; message: string };

interface DropPageProps {
  code: string;
}

export function DropPage({ code }: DropPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoad({ state: 'loading' });
    getDrop(code)
      .then((drop) => {
        if (!cancelled) setLoad({ state: 'ready', drop });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof PublicApiError && err.status === 404) setLoad({ state: 'missing' });
        else setLoad({ state: 'error', message: err instanceof PublicApiError ? err.message : "Couldn't load this drop." });
      });
    return () => {
      cancelled = true;
    };
  }, [code, attempt]);

  if (load.state === 'missing') {
    return <NotFound title="This drop doesn't exist or has expired." />;
  }

  return (
    <div className="drop-page">
      <PublicHeader end={<NewDropLink />} />
      <main className="drop-page__main">
        {load.state === 'loading' && <DropSkeleton />}
        {load.state === 'error' && (
          <div className="drop-page__error" role="alert">
            <p className="drop-page__error-text">{load.message}</p>
            <button type="button" className="btn-secondary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        )}
        {load.state === 'ready' && <DropView drop={load.drop} />}
      </main>
    </div>
  );
}

function DropSkeleton() {
  return (
    <div className="drop-page__skeleton" aria-busy="true" aria-label="Loading drop">
      <span className="drop-page__bar drop-page__bar--title" />
      <span className="drop-page__bar drop-page__bar--meta" />
      <span className="drop-page__bar drop-page__bar--block" />
    </div>
  );
}

function useNow(): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), EXPIRY_TICK_MS);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/**
 * Delete is offered to a guest holding the token from this browser's recent
 * list, and to a signed-in user who owns the drop.
 */
function useCanDelete(code: string): { token: string | undefined; owned: boolean } {
  const [token] = useState<string | undefined>(() => {
    try {
      return loadRecent(window.localStorage).find((d) => d.code === code)?.delete_token;
    } catch {
      return undefined;
    }
  });
  const [owned, setOwned] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((user) => (user ? getMyDrops() : []))
      .then((drops) => {
        if (!cancelled) setOwned(drops.some((d) => d.code === code));
      })
      .catch(() => {
        // Not signed in or offline: the owner check simply does not apply.
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return { token, owned };
}

interface DropViewProps {
  drop: PublicDrop;
}

function DropView({ drop }: DropViewProps) {
  const now = useNow();
  const commands = useMemo(() => dropCommands(window.location.origin, drop.code), [drop.code]);
  const { token, owned } = useCanDelete(drop.code);
  const canDelete = token !== undefined || owned;
  const [reportOpen, setReportOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const title = drop.title || `Drop ${drop.code}`;
  const expiry = describeExpiry(drop.expires_at, now);
  // The Markdown text, when the drop has any, is the first entry of the file list.
  const markdown = drop.markdown ?? null;
  const entries = markdown === null ? drop.files : [markdownEntry(drop.code, markdown), ...drop.files];
  const markdownOnly = markdown !== null && drop.files.length === 0;
  const meta = markdownOnly
    ? `Markdown document · ${formatBytes(drop.total_bytes)}`
    : [`${entries.length} ${entries.length === 1 ? 'file' : 'files'}`, formatBytes(drop.total_bytes)].join(' · ');

  if (deleted) {
    return (
      <div className="drop-page__deleted" role="status">
        <h1 className="drop-page__title">Drop deleted</h1>
        <p className="drop-page__text">Its pull commands no longer work.</p>
        <a href="/" className="btn-primary drop-page__cta">
          Create a drop
        </a>
      </div>
    );
  }

  return (
    <>
      <section className="drop-page__head">
        <p className="drop-page__code mono">{drop.code}</p>
        <h1 className="drop-page__title">{title}</h1>
        <p className="drop-page__meta">
          <span>{meta}</span>
          <span aria-hidden="true"> · </span>
          <span>{expiry}</span>
        </p>
        <div className="drop-page__actions">
          <a className="btn-secondary" href={commands.markdown} download={`${drop.code}.md`}>
            Download .md
          </a>
          {!markdownOnly && <CopyAllButton title={title} files={entries} />}
          <button type="button" className="btn-quiet" onClick={() => setReportOpen(true)}>
            Report
          </button>
          {canDelete && <DeleteControl code={drop.code} token={token} onDeleted={() => setDeleted(true)} />}
        </div>
      </section>

      <DropCommands commands={commands} />

      <section className="drop-page__files" aria-label="Files">
        {markdownOnly && markdown !== null ? (
          <div className="fb fb--single">
            <FileViewer
              file={markdownEntry(drop.code, markdown)}
              action={<CopyButton text={markdown} label="Copy" />}
            />
          </div>
        ) : entries.length > 0 ? (
          <FileBrowser files={entries} pinnedPath={markdown === null ? undefined : `${drop.code}.md`} />
        ) : (
          <p className="drop-page__text">This drop has no files.</p>
        )}
      </section>

      <ReportDialog code={drop.code} open={reportOpen} onClose={() => setReportOpen(false)} />
    </>
  );
}

function CopyAllButton({ title, files }: { title: string; files: PublicDrop['files'] }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const onClick = async () => {
    if (await writeClipboard(dropToMarkdown(title, files))) setCopied(true);
  };

  return (
    <button type="button" className="btn-secondary" onClick={onClick}>
      {copied ? 'Copied' : 'Copy all as Markdown'}
    </button>
  );
}

interface DeleteControlProps {
  code: string;
  token: string | undefined;
  onDeleted: () => void;
}

function DeleteControl({ code, token, onDeleted }: DeleteControlProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteDrop(code, token);
      forgetRecent(code);
      onDeleted();
    } catch (err: unknown) {
      setError(err instanceof PublicApiError ? err.message : 'Could not delete this drop. Try again.');
      setBusy(false);
    }
  };

  if (!confirming) {
    return (
      <button type="button" className="btn-quiet drop-page__danger" onClick={() => setConfirming(true)}>
        Delete
      </button>
    );
  }

  return (
    <div className="drop-page__confirm" role="group" aria-label={`Confirm delete ${code}`}>
      <span className="drop-page__confirm-text">Delete this drop? Its pull commands will stop working.</span>
      <button type="button" className="btn-quiet" onClick={() => setConfirming(false)} disabled={busy}>
        Cancel
      </button>
      <button type="button" className="btn-secondary drop-page__danger" onClick={remove} disabled={busy}>
        {busy ? 'Deleting…' : 'Delete'}
      </button>
      {error && (
        <p role="alert" className="drop-page__error-text">
          {error}
        </p>
      )}
    </div>
  );
}

function forgetRecent(code: string): void {
  try {
    const kept = loadRecent(window.localStorage).filter((d) => d.code !== code);
    saveRecent(window.localStorage, kept);
  } catch {
    // Storage blocked: nothing to forget.
  }
}

