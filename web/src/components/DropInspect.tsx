import { useEffect, useState } from 'react';
import { isUnauthorized } from '../lib/api';
import { useApi } from '../lib/ApiContext';
import type { DropCommands } from '../lib/dropCommands';
import { formatBytes } from '../lib/format';
import type { DropDetail } from '../lib/types';
import { CopyButton } from './CopyButton';

const PREVIEW_LINES = 40;

export interface DropInspectProps {
  slug: string;
  /** Session cache key; changes when the drop's summary changes. */
  cacheKey: string;
  cache: Map<string, DropDetail>;
  commands: DropCommands;
}

/** Inline detail panel for one drop: pull commands, files and a bundle preview. */
export function DropInspect({ slug, cacheKey, cache, commands }: DropInspectProps) {
  const { api, signOut } = useApi();
  const [detail, setDetail] = useState<DropDetail | null>(() => cache.get(cacheKey) ?? null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const hit = cache.get(cacheKey);
    if (hit) {
      setDetail(hit);
      return;
    }
    let cancelled = false;
    setFailed(false);
    api
      .getDrop(slug)
      .then((d) => {
        if (cancelled) return;
        cache.set(cacheKey, d);
        setDetail(d);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) signOut();
        else setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [api, signOut, slug, cacheKey, cache, attempt]);

  return (
    <div className="drops__inspect">
      <div className="drops__cmds">
        <CommandLine label="PowerShell" value={commands.powershell} />
        <CommandLine label="POSIX" value={commands.posix} />
        <div className="drops__cmd">
          <span className="label drops__cmd-label">Markdown</span>
          <a
            className="mono drops__cmd-value drops__link"
            href={commands.markdown}
            target="_blank"
            rel="noopener noreferrer"
          >
            {commands.markdown}
          </a>
          <CopyButton text={commands.markdown} />
        </div>
      </div>

      {failed && (
        <div className="drops__inspect-state">
          <p className="drops__muted">Couldn&rsquo;t load this drop.</p>
          <button type="button" className="btn-ghost drops__act" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>
        </div>
      )}

      {!failed && detail === null && (
        <p className="mono drops__muted drops__inspect-state" role="status">
          Loading…
        </p>
      )}

      {detail !== null && <DropDetailBody detail={detail} />}
    </div>
  );
}

function CommandLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="drops__cmd">
      <span className="label drops__cmd-label">{label}</span>
      <code className="mono drops__cmd-value">{value}</code>
      <CopyButton text={value} />
    </div>
  );
}

function DropDetailBody({ detail }: { detail: DropDetail }) {
  const lines = detail.bundle.split('\n');
  const preview = lines.slice(0, PREVIEW_LINES).join('\n');
  const truncated = lines.length > PREVIEW_LINES;

  return (
    <div className="drops__detail">
      {detail.files.length === 0 ? (
        <p className="drops__muted">No files in this drop.</p>
      ) : (
        <ul className="drops__files" aria-label="Files">
          {detail.files.map((f) => (
            <li key={f.filename} className="drops__file">
              <span className="mono drops__fname">{f.filename}</span>
              <span className="mono drops__ext">{extensionOf(f.filename)}</span>
              <span className="mono drops__fsize">{formatBytes(f.size_bytes)}</span>
              {f.is_binary === 1 && <span className="drops__binary mono">binary</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="drops__preview-head">
        <span className="label">{detail.slug}.md</span>
        {truncated && <span className="mono drops__muted">first {PREVIEW_LINES} lines</span>}
      </div>
      <pre className="drops__preview mono" tabIndex={0}>
        {preview}
      </pre>
    </div>
  );
}

function extensionOf(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i > 0 && i < filename.length - 1 ? filename.slice(i + 1).toLowerCase() : '—';
}
