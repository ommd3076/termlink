import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useStudio } from '../../lib/StudioContext';
import { formatBytes } from '../../lib/format';
import { isValidSlug } from '../../../../worker/src/sanitize';
import { FilesTab } from './FilesTab';
import { useStudioDraft, type StudioDraft } from './useStudioDraft';
import './DropStudio.css';

/** Mirrors worker LIMITS (worker/src/validate.ts). Keep in sync. */
const TITLE_MAX = 120;
const TAGS_MAX = 200;
const SLUG_HINT = 'Use lowercase letters, digits and hyphens, and avoid reserved names.';

type Tab = 'files' | 'preview';
const TABS: { id: Tab; label: string }[] = [
  { id: 'files', label: 'Files' },
  { id: 'preview', label: 'Preview' },
];

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Slide-over editor for creating and editing drops. Rendered once in the dashboard. */
export function DropStudio() {
  const { isOpen, editingSlug, closeStudio } = useStudio();
  return (
    <AnimatePresence>
      {isOpen && (
        <StudioPanel key={editingSlug ?? '__new__'} editingSlug={editingSlug} onClose={closeStudio} />
      )}
    </AnimatePresence>
  );
}

interface StudioPanelProps {
  editingSlug: string | null;
  onClose: () => void;
}

function StudioPanel({ editingSlug, onClose }: StudioPanelProps) {
  const reduce = useReducedMotion();
  const ids = useId();
  const titleId = `${ids}-title`;
  const slugId = `${ids}-slug`;
  const slugHintId = `${ids}-slug-hint`;
  const titleFieldId = `${ids}-title-field`;
  const tagsId = `${ids}-tags`;
  const panelRef = useRef<HTMLElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const isEdit = editingSlug !== null;
  const { draft, setDraft, load, dirty } = useStudioDraft(editingSlug);
  const [tab, setTab] = useState<Tab>('files');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const loading = load.status === 'loading';
  const slugValid = isValidSlug(draft.slug);
  const titleLength = draft.title.trim().length;
  const titleValid = titleLength >= 1 && titleLength <= TITLE_MAX;
  const tagsValid = draft.tags.length <= TAGS_MAX;
  const formValid = slugValid && titleValid && tagsValid;

  const requestClose = useCallback(() => {
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }, [dirty, onClose]);

  // Lock body scroll; restore it and return focus to the trigger on close.
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = priorOverflow;
      previous?.focus();
    };
  }, []);

  // Move focus into the drawer once the form is usable.
  useEffect(() => {
    if (loading) return;
    const target = isEdit ? titleRef.current : slugRef.current;
    target?.focus();
  }, [isEdit, loading]);

  // Escape closes (guarded by the discard prompt); Tab is trapped in the drawer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Controls inside the drawer (rename input, editor) may claim a key first.
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmDiscard) setConfirmDiscard(false);
        else requestClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);
      if (!inside) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirmDiscard, requestClose]);

  const onSlugChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value.toLowerCase().replace(/\s+/g, '-');
    setDraft((d: StudioDraft) => ({ ...d, slug: next }));
  };

  const slugHint = !isEdit && draft.slug !== '' && !slugValid ? SLUG_HINT : null;
  const titleHint = draft.title !== '' && !titleValid ? `Title must be 1–${TITLE_MAX} characters.` : null;
  const tagsHint = !tagsValid ? `Tags must be ${TAGS_MAX} characters or fewer.` : null;

  const includedFiles = draft.files.filter((f) => f.included);
  const includedBytes = includedFiles.reduce((sum, f) => sum + f.size_bytes, 0);
  const summary =
    draft.customMarkdown !== null
      ? `Markdown mode · ${formatBytes(includedBytes)}`
      : `${includedFiles.length} ${includedFiles.length === 1 ? 'file' : 'files'} · ${formatBytes(includedBytes)}`;

  const overlayFade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' } };
  const panelTransition = reduce
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 320, damping: 34 };

  return (
    <>
      <motion.div
        className="studio__overlay"
        aria-hidden="true"
        onClick={requestClose}
        initial={overlayFade.initial}
        animate={overlayFade.animate}
        exit={overlayFade.exit}
        transition={{ duration: reduce ? 0 : 0.2 }}
      />
      <motion.aside
        ref={panelRef}
        className="studio"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={panelMotion.initial}
        animate={panelMotion.animate}
        exit={panelMotion.exit}
        transition={panelTransition}
      >
        <header className="studio__head">
          <div className="studio__head-text">
            <span className="label studio__kicker">DROP STUDIO</span>
            <h2 id={titleId} className="studio__title">
              {isEdit ? (
                <>
                  Edit <span className="mono studio__slug">{editingSlug}</span>
                </>
              ) : (
                'New drop'
              )}
            </h2>
          </div>
          <button type="button" className="studio__close" aria-label="Close drop studio" onClick={requestClose}>
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="studio__body">
          {loading && <p className="studio__loading mono">Loading drop…</p>}
          {load.status === 'error' && (
            <p className="studio__notice" role="alert">
              {load.message}
            </p>
          )}

          <form className="studio__fields" onSubmit={(e) => e.preventDefault()} noValidate>
            <div className="studio__field">
              <label htmlFor={slugId} className="label">
                Slug
              </label>
              <input
                id={slugId}
                ref={slugRef}
                type="text"
                className="mono studio__input"
                value={draft.slug}
                onChange={onSlugChange}
                readOnly={isEdit}
                disabled={loading}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={slugHint !== null}
                aria-describedby={slugHint ? slugHintId : undefined}
              />
              {slugHint && (
                <p id={slugHintId} className="studio__hint">
                  {slugHint}
                </p>
              )}
            </div>

            <div className="studio__field">
              <label htmlFor={titleFieldId} className="label">
                Title
              </label>
              <input
                id={titleFieldId}
                ref={titleRef}
                type="text"
                className="studio__input"
                value={draft.title}
                onChange={(e) => {
                  const value = e.target.value;
                  setDraft((d: StudioDraft) => ({ ...d, title: value }));
                }}
                disabled={loading}
                autoComplete="off"
                aria-invalid={titleHint !== null}
              />
              {titleHint && <p className="studio__hint">{titleHint}</p>}
            </div>

            <div className="studio__field studio__field--wide">
              <label htmlFor={tagsId} className="label">
                Tags
              </label>
              <input
                id={tagsId}
                type="text"
                className="studio__input"
                value={draft.tags}
                placeholder="comma, separated"
                onChange={(e) => {
                  const value = e.target.value;
                  setDraft((d: StudioDraft) => ({ ...d, tags: value }));
                }}
                disabled={loading}
                autoComplete="off"
                aria-invalid={tagsHint !== null}
              />
              {tagsHint && <p className="studio__hint">{tagsHint}</p>}
            </div>
          </form>

          <div className="studio__tabs" role="tablist" aria-label="Drop sections">
            {TABS.map((t) => {
              const selected = t.id === tab;
              return (
                <button
                  key={t.id}
                  id={`${ids}-tab-${t.id}`}
                  type="button"
                  role="tab"
                  className="studio__tab mono"
                  aria-selected={selected}
                  aria-controls={`${ids}-panel`}
                  onClick={() => setTab(t.id)}
                >
                  {selected && (
                    <motion.span
                      layoutId="studio-tab-indicator"
                      className="studio__tab-indicator"
                      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="studio__tab-text">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div
            id={`${ids}-panel`}
            role="tabpanel"
            aria-labelledby={`${ids}-tab-${tab}`}
            className="studio__tabpanel"
          >
            {tab === 'files' ? (
              <FilesTab draft={draft} setDraft={setDraft} />
            ) : (
              <p className="studio__empty">Preview appears once there is content to bundle.</p>
            )}
          </div>
        </div>

        <footer className="studio__foot">
          <p className="studio__summary mono">{summary}</p>
          {confirmDiscard && (
            <div className="studio__confirm" role="alert">
              <span>Discard unsaved changes?</span>
              <button type="button" className="btn-ghost studio__confirm-btn" onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </button>
              <button type="button" className="btn studio__confirm-btn" onClick={onClose}>
                Discard
              </button>
            </div>
          )}
          <div className="studio__actions">
            <button type="button" className="btn-ghost" onClick={requestClose}>
              Cancel
            </button>
            <button type="button" className="btn" disabled={!formValid || loading}>
              Save drop
            </button>
          </div>
        </footer>
      </motion.aside>
    </>
  );
}
