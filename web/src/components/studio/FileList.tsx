import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sanitizeFilename } from '../../../../worker/src/sanitize';
import { formatBytes } from '../../lib/format';
import { Menu, type MenuEntry } from '../ui/Menu';
import type { DraftFile } from './useStudioDraft';

export interface FileListProps {
  files: DraftFile[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onSetAll: (included: boolean) => void;
  onEdit: (id: string) => void;
  editingId: string | null;
}

/** Inline rename for one row. Enter or leaving the field saves; Escape cancels. */
function RenameField({
  name,
  taken,
  onCommit,
  onCancel,
}: {
  name: string;
  taken: string[];
  onCommit: (next: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const commit = () => {
    if (done.current) return;
    if (value === name) {
      done.current = true;
      onCancel();
      return;
    }
    const checked = sanitizeFilename(value);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    if (taken.includes(checked.name.toLowerCase())) {
      setError(`${checked.name} already exists in this drop`);
      return;
    }
    done.current = true;
    onCommit(checked.name);
  };

  const cancel = () => {
    done.current = true;
    onCancel();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    commit();
  };

  return (
    <form className="filerow__rename" onSubmit={onSubmit} noValidate>
      <input
        ref={ref}
        type="text"
        className="mono filerow__rename-input"
        value={value}
        aria-label={`Rename ${name}`}
        aria-invalid={error !== null}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
      />
      {error && (
        <span className="studio__hint filerow__rename-error" role="alert">
          {error}
        </span>
      )}
    </form>
  );
}

/** Animated list of draft files with include checkboxes and a per-file overflow menu. */
export function FileList({
  files,
  onToggle,
  onRemove,
  onRename,
  onSetAll,
  onEdit,
  editingId,
}: FileListProps) {
  const reduce = useReducedMotion();
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const included = files.filter((f) => f.included);
  const includedBytes = included.reduce((sum, f) => sum + f.size_bytes, 0);

  const exit = reduce ? { opacity: 0 } : { x: -12, opacity: 0 };
  // Excluded rows fade to half opacity through the animated value, not a CSS rule, so they never stack.
  const transition = reduce ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' as const };

  const menuFor = (f: DraftFile): MenuEntry[] => {
    const items: MenuEntry[] = [];
    if (!f.is_binary) {
      items.push({ id: 'edit', label: 'Edit', icon: 'edit', onSelect: () => onEdit(f.id) });
    }
    items.push({ id: 'rename', label: 'Rename', onSelect: () => setRenamingId(f.id) });
    items.push({ kind: 'separator', id: 'sep' });
    items.push({ id: 'remove', label: 'Remove', icon: 'trash', tone: 'danger', onSelect: () => onRemove(f.id) });
    return items;
  };

  return (
    <section className="filelist" aria-label="Drop files">
      <div className="filelist__head">
        <span className="filelist__title">Files</span>
        <span className="filelist__summary">
          {included.length} of {files.length} included · {formatBytes(includedBytes)}
        </span>
        <div className="filelist__bulk">
          <button
            type="button"
            className="filelist__bulk-btn"
            onClick={() => onSetAll(true)}
            disabled={included.length === files.length}
          >
            Select all
          </button>
          <button
            type="button"
            className="filelist__bulk-btn"
            onClick={() => onSetAll(false)}
            disabled={included.length === 0}
          >
            Select none
          </button>
        </div>
      </div>

      <ul className="filelist__list">
        <AnimatePresence initial={false}>
          {files.map((f) => (
            <motion.li
              key={f.id}
              layout
              className={`filerow${f.included ? '' : ' is-excluded'}${editingId === f.id ? ' is-editing' : ''}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: f.included ? 1 : 0.5, y: 0 }}
              exit={exit}
              transition={transition}
            >
              <label className="filerow__check">
                <input
                  type="checkbox"
                  checked={f.included}
                  onChange={() => onToggle(f.id)}
                  aria-label={`Include ${f.filename}`}
                />
              </label>

              {renamingId === f.id ? (
                <RenameField
                  name={f.filename}
                  taken={files.filter((o) => o.id !== f.id).map((o) => o.filename.toLowerCase())}
                  onCommit={(next) => {
                    setRenamingId(null);
                    onRename(f.id, next);
                  }}
                  onCancel={() => setRenamingId(null)}
                />
              ) : (
                <span className="mono filerow__name" title={f.filename}>
                  {f.filename}
                </span>
              )}

              <span className="mono filerow__size">
                {formatBytes(f.size_bytes)}
                {f.is_binary && <span className="filerow__binary"> · binary</span>}
              </span>

              <Menu label={`Actions for ${f.filename}`} items={menuFor(f)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
