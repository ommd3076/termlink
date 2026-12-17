import { useMemo } from 'react';
import { resolveBundle } from '../../../../worker/src/markdown';
import { isValidSlug } from '../../../../worker/src/sanitize';
import { CopyButton } from '../CopyButton';
import { dropCommands } from '../../lib/dropCommands';
import { formatBytes } from '../../lib/format';
import type { StudioDraft } from './useStudioDraft';
import './BundlePreview.css';

export interface BundlePreviewProps {
  draft: StudioDraft;
}

/** Live combined markdown: the exact bundle the worker serves, built by the shared resolveBundle. */
export function BundlePreview({ draft }: BundlePreviewProps) {
  const slugValid = isValidSlug(draft.slug);

  const bundle = useMemo(
    () =>
      resolveBundle({
        slug: draft.slug,
        title: draft.title.trim(),
        custom_markdown: draft.customMarkdown,
        files: draft.files
          .filter((f) => f.included)
          .map((f) => ({
            filename: f.filename,
            content_b64: f.content_b64,
            size_bytes: f.size_bytes,
            is_binary: f.is_binary ? 1 : 0,
          })),
      }),
    [draft.slug, draft.title, draft.customMarkdown, draft.files],
  );

  const lines = useMemo(() => bundle.split('\n').length - 1, [bundle]);
  const bytes = useMemo(() => new TextEncoder().encode(bundle).length, [bundle]);
  const commands = slugValid ? dropCommands(window.location.origin, draft.slug) : null;

  return (
    <div className="preview">
      <div className="preview__head">
        <span className="mono preview__name">{`${draft.slug || '<slug>'}.md`}</span>
        <span className="mono preview__meta">
          {lines} {lines === 1 ? 'line' : 'lines'} · {formatBytes(bytes)}
        </span>
        <CopyButton text={bundle} label="Copy bundle" compact />
      </div>
      <pre className="mono preview__code" aria-label="Bundle preview" tabIndex={0}>
        {bundle}
      </pre>

      {commands ? (
        <div className="preview__cmds">
          <CommandRow label="PowerShell" value={commands.powershell} />
          <CommandRow label="POSIX" value={commands.posix} />
        </div>
      ) : (
        <p className="preview__cmds-empty">Pull commands appear once the slug is valid.</p>
      )}
    </div>
  );
}

function CommandRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="preview__cmd">
      <span className="label preview__cmd-label">{label}</span>
      <code className="mono preview__cmd-value">{value}</code>
      <CopyButton text={value} label="Copy" compact />
    </div>
  );
}
