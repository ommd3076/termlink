import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { b64ToUtf8, bytesToB64, utf8ToB64 } from '../../../../worker/src/base64';
import { sanitizeFilename } from '../../../../worker/src/sanitize';
import { DropZone, readFiles } from './DropZone';
import { FileEditor } from './FileEditor';
import { FileList } from './FileList';
import { INGEST_LIMITS, ingestDrop, type IncomingFile, type IngestState, type Rejection } from './ingest';
import { nextFileId, type DraftFile, type StudioDraft } from './useStudioDraft';

interface Notice {
  id: number;
  tone: 'amber' | 'muted';
  text: string;
}

export interface FilesTabProps {
  draft: StudioDraft;
  setDraft: Dispatch<SetStateAction<StudioDraft>>;
  /** Receives files dropped anywhere in the drawer. Cleared on unmount. */
  dropRef: MutableRefObject<((files: File[]) => Promise<void>) | null>;
}

/** Open editor. initialText is captured once at open so keystrokes never re-decode. */
type EditorTarget = { kind: 'file'; id: string; initialText: string } | { kind: 'markdown'; initialText: string };

function toIngestState(d: StudioDraft): IngestState {
  return { files: d.files, customMarkdown: d.customMarkdown, markdownName: d.markdownName };
}

function decodeText(b64: string): string {
  try {
    return b64ToUtf8(b64);
  } catch {
    return '';
  }
}

function NewFileForm({
  taken,
  onCreate,
  onCancel,
}: {
  taken: string[];
  onCreate: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const checked = sanitizeFilename(value);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    if (taken.includes(checked.name.toLowerCase())) {
      setError(`${checked.name} already exists in this drop`);
      return;
    }
    onCreate(checked.name);
  };

  return (
    <form className="newfile" onSubmit={submit} noValidate>
      <label className="visually-hidden" htmlFor="newfile-name">
        New file name
      </label>
      <input
        id="newfile-name"
        type="text"
        className="mono newfile__input"
        value={value}
        placeholder="notes.txt"
        autoComplete="off"
        spellCheck={false}
        autoFocus
        aria-invalid={error !== null}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
      />
      <button type="submit" className="btn-secondary newfile__btn">
        Create
      </button>
      <button type="button" className="btn-secondary newfile__btn" onClick={onCancel}>
        Cancel
      </button>
      {error && (
        <p className="studio__hint newfile__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Files tab: drop target, markdown-mode banner, file list and inline editor. */
export function FilesTab({ draft, setDraft, dropRef }: FilesTabProps) {
  const reduce = useReducedMotion();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [creating, setCreating] = useState(false);
  const noticeSeq = useRef(0);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  });

  const pushNotices = useCallback((items: { tone: Notice['tone']; text: string }[]) => {
    setNotices(
      items.map((n) => {
        noticeSeq.current += 1;
        return { id: noticeSeq.current, ...n };
      }),
    );
  }, []);

  const onFiles = useCallback(
    (incoming: IncomingFile[], unreadable: Rejection[]) => {
      const outcome = ingestDrop(toIngestState(draftRef.current), incoming, nextFileId);
      setDraft((d) => ({ ...d, ...outcome.next }));
      pushNotices([
        ...outcome.notices.map((text) => ({ tone: 'muted' as const, text })),
        ...[...unreadable, ...outcome.rejected].map((r) => ({
          tone: 'amber' as const,
          text: `${r.name}: ${r.reason}`,
        })),
      ]);
    },
    [setDraft, pushNotices],
  );

  // Drawer-wide drop: the panel forwards files here while the Files tab is open.
  const ingestDropped = useCallback(
    async (list: File[]) => {
      const { incoming, unreadable } = await readFiles(list);
      if (incoming.length > 0 || unreadable.length > 0) onFiles(incoming, unreadable);
    },
    [onFiles],
  );
  useEffect(() => {
    dropRef.current = ingestDropped;
    return () => {
      dropRef.current = null;
    };
  }, [dropRef, ingestDropped]);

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
    setEditor(null);
    pushNotices([{ tone: 'muted', text: 'Markdown is now a regular file' }]);
  };

  const removeMarkdown = () => {
    setDraft((d) => ({ ...d, customMarkdown: null, markdownName: null }));
    setEditor(null);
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
    setEditor((cur) => (cur?.kind === 'file' && cur.id === id ? null : cur));
  };

  const setAllIncluded = (included: boolean) => {
    setDraft((d) => ({ ...d, files: d.files.map((f) => ({ ...f, included })) }));
  };

  const createFile = (name: string) => {
    if (draft.files.length >= INGEST_LIMITS.maxFiles) {
      pushNotices([{ tone: 'amber', text: `${name}: a drop holds at most ${INGEST_LIMITS.maxFiles} files` }]);
      setCreating(false);
      return;
    }
    const id = nextFileId();
    setDraft((d) => ({
      ...d,
      files: [
        ...d.files,
        { id, filename: name, content_b64: '', size_bytes: 0, is_binary: false, included: true },
      ],
    }));
    setCreating(false);
    setNotices([]);
    setEditor({ kind: 'file', id, initialText: '' });
  };

  const servedAs = `${draft.slug || '<slug>'}.md`;
  const editingFile =
    editor?.kind === 'file' ? draft.files.find((f) => f.id === editor.id) ?? null : null;
  const markdownOpen = editor?.kind === 'markdown' && draft.customMarkdown !== null;
  const editorTakenNames = (self: string | null) =>
    draft.files.filter((f) => f.id !== self).map((f) => f.filename.toLowerCase());

  const editorView = markdownOpen
    ? {
        key: 'markdown',
        name: servedAs,
        renamable: false,
        taken: [] as string[],
        initialText: editor?.kind === 'markdown' ? editor.initialText : '',
        onCommit: (text: string) => setDraft((d) => ({ ...d, customMarkdown: text })),
        onRename: () => undefined,
      }
    : editingFile
      ? {
          key: editingFile.id,
          name: editingFile.filename,
          renamable: true,
          taken: editorTakenNames(editingFile.id),
          initialText: editor?.kind === 'file' ? editor.initialText : '',
          onCommit: (text: string) => {
            const bytes = new TextEncoder().encode(text);
            setDraft((d) => ({
              ...d,
              files: d.files.map((f) =>
                f.id === editingFile.id
                  ? { ...f, content_b64: bytesToB64(bytes), size_bytes: bytes.length, is_binary: false }
                  : f,
              ),
            }));
          },
          onRename: (name: string) =>
            setDraft((d) => ({
              ...d,
              files: d.files.map((f) => (f.id === editingFile.id ? { ...f, filename: name } : f)),
            })),
        }
      : null;

  const editorTransition = reduce ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' as const };
  const editorMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { height: 0, opacity: 0 }, animate: { height: 'auto', opacity: 1 }, exit: { height: 0, opacity: 0 } };

  return (
    <div className="files">
      {draft.customMarkdown !== null && (
        <div className="studio__md" role="status">
          <p className="studio__md-text">
            Markdown mode — this file is served as <span className="mono">{servedAs}</span>
          </p>
          <div className="studio__md-actions">
            <button
              type="button"
              className="btn-secondary studio__md-btn"
              onClick={() =>
                setEditor(markdownOpen ? null : { kind: 'markdown', initialText: draft.customMarkdown ?? '' })
              }
              aria-expanded={markdownOpen}
            >
              {markdownOpen ? 'Close markdown editor' : 'Edit markdown'}
            </button>
            <button type="button" className="btn-secondary studio__md-btn" onClick={treatAsFile}>
              Treat as a regular file instead
            </button>
            <button type="button" className="btn-secondary studio__md-btn" onClick={removeMarkdown}>
              Remove
            </button>
          </div>
        </div>
      )}

      <DropZone onFiles={onFiles} compact={draft.files.length > 0 || draft.customMarkdown !== null} />

      {notices.length > 0 && (
        <ul className="files__notices" aria-live="polite">
          {notices.map((n) => (
            <li key={n.id} className={`files__notice files__notice--${n.tone}`}>
              {n.text}
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence initial={false}>
        {editorView && (
          <motion.div
            key={editorView.key}
            className="files__editor"
            initial={editorMotion.initial}
            animate={editorMotion.animate}
            exit={editorMotion.exit}
            transition={editorTransition}
          >
            <FileEditor
              name={editorView.name}
              renamable={editorView.renamable}
              takenNames={editorView.taken}
              initialText={editorView.initialText}
              onCommit={editorView.onCommit}
              onRename={editorView.onRename}
              onDone={() => setEditor(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {draft.customMarkdown === null && draft.files.length === 0 && (
        <p className="studio__empty">No files yet.</p>
      )}

      {draft.files.length > 0 && (
        <FileList
          files={draft.files}
          onToggle={toggleFile}
          onRemove={removeFile}
          onRename={(id, name) =>
            setDraft((d) => ({
              ...d,
              files: d.files.map((f) => (f.id === id ? { ...f, filename: name } : f)),
            }))
          }
          onSetAll={setAllIncluded}
          onEdit={(id) => {
            const target = draft.files.find((f) => f.id === id);
            setNotices([]);
            setEditor({ kind: 'file', id, initialText: target ? decodeText(target.content_b64) : '' });
          }}
          editingId={editingFile?.id ?? null}
        />
      )}

      {draft.customMarkdown === null &&
        (creating ? (
          <NewFileForm
            taken={editorTakenNames(null)}
            onCreate={createFile}
            onCancel={() => setCreating(false)}
          />
        ) : (
          <button type="button" className="btn-secondary files__new" onClick={() => setCreating(true)}>
            New file
          </button>
        ))}
    </div>
  );
}
