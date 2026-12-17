import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { bytesToB64 } from '../../../../worker/src/base64';
import { DropZone } from './DropZone';
import { FileList } from './FileList';
import { ingestDrop, type IncomingFile, type IngestState, type Rejection } from './ingest';
import { nextFileId, type DraftFile, type StudioDraft } from './useStudioDraft';

interface Notice {
  id: number;
  tone: 'amber' | 'muted';
  text: string;
}

export interface FilesTabProps {
  draft: StudioDraft;
  setDraft: Dispatch<SetStateAction<StudioDraft>>;
}

function toIngestState(d: StudioDraft): IngestState {
  return { files: d.files, customMarkdown: d.customMarkdown, markdownName: d.markdownName };
}

/** Files tab: drop target, markdown-mode banner and ingest notices. */
export function FilesTab({ draft, setDraft }: FilesTabProps) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const noticeSeq = useRef(0);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  });

  const onFiles = useCallback(
    (incoming: IncomingFile[], unreadable: Rejection[]) => {
      const outcome = ingestDrop(toIngestState(draftRef.current), incoming, nextFileId);
      setDraft((d) => ({ ...d, ...outcome.next }));

      const next: Notice[] = [
        ...outcome.notices.map((text) => ({ id: 0, tone: 'muted' as const, text })),
        ...[...unreadable, ...outcome.rejected].map((r) => ({
          id: 0,
          tone: 'amber' as const,
          text: `${r.name}: ${r.reason}`,
        })),
      ].map((n) => {
        noticeSeq.current += 1;
        return { ...n, id: noticeSeq.current };
      });
      setNotices(next);
    },
    [setDraft],
  );

  const treatAsFile = () => {
    setDraft((d) => {
      if (d.customMarkdown === null) return d;
      const name = d.markdownName ?? (d.slug ? `${d.slug}.md` : 'drop.md');
      const bytes = new TextEncoder().encode(d.customMarkdown);
      const entry: DraftFile = {
        id: nextFileId(),
        filename: name,
        content_b64: bytesToB64(bytes),
        size_bytes: bytes.length,
        is_binary: false,
        included: true,
      };
      const files = [...d.files.filter((f) => f.filename.toLowerCase() !== name.toLowerCase()), entry];
      return { ...d, files, customMarkdown: null, markdownName: null };
    });
    setNotices([{ id: ++noticeSeq.current, tone: 'muted', text: 'Markdown is now a regular file' }]);
  };

  const removeMarkdown = () => {
    setDraft((d) => ({ ...d, customMarkdown: null, markdownName: null }));
    setNotices([]);
  };

  const toggleFile = (id: string) => {
    setDraft((d) => ({
      ...d,
      files: d.files.map((f) => (f.id === id ? { ...f, included: !f.included } : f)),
    }));
  };

  const removeFile = (id: string) => {
    setDraft((d) => ({ ...d, files: d.files.filter((f) => f.id !== id) }));
  };

  const setAllIncluded = (included: boolean) => {
    setDraft((d) => ({ ...d, files: d.files.map((f) => ({ ...f, included })) }));
  };

  const servedAs = `${draft.slug || '<slug>'}.md`;

  return (
    <div className="files">
      {draft.customMarkdown !== null && (
        <div className="studio__md" role="status">
          <p className="studio__md-text">
            Markdown mode — this file is served as <span className="mono">{servedAs}</span>
          </p>
          <div className="studio__md-actions">
            <button type="button" className="btn-ghost studio__md-btn" onClick={treatAsFile}>
              Treat as a regular file instead
            </button>
            <button type="button" className="btn-ghost studio__md-btn" onClick={removeMarkdown}>
              Remove
            </button>
          </div>
        </div>
      )}

      <DropZone onFiles={onFiles} />

      {notices.length > 0 && (
        <ul className="files__notices" aria-live="polite">
          {notices.map((n) => (
            <li key={n.id} className={`files__notice files__notice--${n.tone} mono`}>
              {n.text}
            </li>
          ))}
        </ul>
      )}

      {draft.customMarkdown === null && draft.files.length === 0 && (
        <p className="studio__empty">No files yet.</p>
      )}

      {draft.files.length > 0 && (
        <FileList
          files={draft.files}
          onToggle={toggleFile}
          onRemove={removeFile}
          onSetAll={setAllIncluded}
        />
      )}
    </div>
  );
}
