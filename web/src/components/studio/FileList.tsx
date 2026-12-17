import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { formatBytes } from '../../lib/format';
import { Icon } from '../ui/Icon';
import type { DraftFile } from './useStudioDraft';

export interface FileListProps {
  files: DraftFile[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onSetAll: (included: boolean) => void;
  onEdit: (id: string) => void;
  editingId: string | null;
}

/** Animated list of draft files with include checkboxes. Only included files are saved and previewed. */
export function FileList({ files, onToggle, onRemove, onSetAll, onEdit, editingId }: FileListProps) {
  const reduce = useReducedMotion();
  const included = files.filter((f) => f.included);
  const includedBytes = included.reduce((sum, f) => sum + f.size_bytes, 0);

  const enter = reduce ? { opacity: 0 } : { y: 10, opacity: 0 };
  const exit = reduce ? { opacity: 0 } : { x: -12, opacity: 0 };
  const transition = reduce ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' as const };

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
              initial={enter}
              animate={{ y: 0, x: 0, opacity: f.included ? 1 : 0.5 }}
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
              <span className="mono filerow__name" title={f.filename}>
                {f.filename}
              </span>
              <span className="filerow__meta">
                <span className="mono filerow__size">{formatBytes(f.size_bytes)}</span>
                {f.is_binary && <span className="filerow__tag">binary</span>}
                {!f.is_binary && (
                  <button
                    type="button"
                    className="filerow__edit"
                    aria-label={`Edit ${f.filename}`}
                    onClick={() => onEdit(f.id)}
                  >
                    Edit
                  </button>
                )}
              </span>
              <button
                type="button"
                className="filerow__remove"
                aria-label={`Remove ${f.filename}`}
                onClick={() => onRemove(f.id)}
              >
                <Icon name="close" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
