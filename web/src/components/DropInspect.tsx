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

/** Inline detail for one drop: its three commands, its files and an optional markdown preview. */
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
      <dl className="drops__cmds">
        <CommandLine label="PowerShell" value={commands.powershell} />
        <CommandLine label="Shell" value={commands.posix} />
        <CommandLine label="Markdown" value={commands.markdown} />
      </dl>

      {failed && (
        <div className="drops__inspect-state">
          <p className="drops__muted">Couldn&rsquo;t load this drop.</p>
          <button type="button" className="btn-secondary drops__act" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>
        </div>
      )}

      {!failed && detail === null && (
        <p className="drops__muted drops__inspect-state" role="status">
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
      <dt className="drops__cmd-label">{label}</dt>
      <dd className="drops__cmd-row">
        <code className="mono drops__cmd-value">{value}</code>
        <CopyButton compact label={`Copy ${label} command`} text={value} />
      </dd>
    </div>
  );
}

function DropDetailBody({ detail }: { detail: DropDetail }) {
  const [showPreview, setShowPreview] = useState(false);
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
              <span className="drops__fsize">
                {formatBytes(f.size_bytes)}
                {f.is_binary === 1 && ' · binary'}
              </span>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="btn-quiet drops__preview-toggle"
        aria-expanded={showPreview}
        onClick={() => setShowPreview((v) => !v)}
      >
        {showPreview ? 'Hide .md preview' : 'Show .md preview'}
      </button>

      {showPreview && (
        <div className="drops__preview-block">
          <div className="drops__preview-head">
            <span className="mono drops__preview-name">{detail.slug}.md</span>
            {truncated && <span className="drops__muted">first {PREVIEW_LINES} lines</span>}
          </div>
          <pre className="drops__preview mono" tabIndex={0}>
            {preview}
          </pre>
        </div>
      )}
    </div>
  );
}
