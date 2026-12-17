import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ApiError, isUnauthorized } from '../../lib/api';
import { useApi } from '../../lib/ApiContext';
import { useDrops } from '../../lib/DropsContext';
import { useStudio } from '../../lib/StudioContext';
import { useTelemetry } from '../../lib/TelemetryContext';
import { useToast } from '../../lib/ToastContext';
import { formatBytes } from '../../lib/format';
import type { DropInput } from '../../lib/types';
import { isValidSlug } from '../../../../worker/src/sanitize';
import { Icon } from '../ui/Icon';
import { BundlePreview } from './BundlePreview';
import { FilesTab } from './FilesTab';
import { useStudioDraft, type StudioDraft } from './useStudioDraft';
import './DropStudio.css';

/** Mirrors worker LIMITS (worker/src/validate.ts). Keep in sync. */
const TITLE_MAX = 120;
const TAGS_MAX = 200;
const SLUG_HINT = 'Use lowercase letters, digits and hyphens, and avoid reserved names.';
const SAVE_FALLBACK = "Couldn't save this drop. Try again.";
const SAVING_BLOCKED = 'Drops are still loading. Try again in a moment.';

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
  const { api, signOut } = useApi();
  const { drops, refresh: refreshDrops } = useDrops();
  const telemetry = useTelemetry();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('files');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
        if (confirmOverwrite) setConfirmOverwrite(false);
        else if (confirmDiscard) setConfirmDiscard(false);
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
  }, [confirmDiscard, confirmOverwrite, requestClose]);

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    const input: DropInput = {
      title: draft.title.trim(),
      tags: draft.tags,
      custom_markdown: draft.customMarkdown,
      files: draft.files
        .filter((f) => f.included)
        .map((f) => ({ filename: f.filename, content_b64: f.content_b64, is_binary: f.is_binary })),
    };
    try {
      const saved = await api.putDrop(draft.slug, input);
      toast.show(`Saved ${saved.slug}`);
      void refreshDrops();
      void telemetry.refresh();
      onClose();
    } catch (err: unknown) {
      if (isUnauthorized(err)) {
        signOut();
        return;
      }
      setSaveError(err instanceof ApiError && err.message ? err.message : SAVE_FALLBACK);
      setSaving(false);
    }
  };

  const onSaveClick = () => {
    if (drops === null) {
      setSaveError(SAVING_BLOCKED);
      return;
    }
    if (!isEdit && drops.some((d) => d.slug === draft.slug)) {
      setConfirmOverwrite(true);
      return;
    }
    void save();
  };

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
          <button type="button" className="icon-btn studio__close" aria-label="Close drop studio" onClick={requestClose}>
            <Icon name="close" />
          </button>
        </header>

        <div className="studio__body">
          {loading && <p className="studio__loading">Loading drop…</p>}
          {load.status === 'error' && (
            <p className="studio__notice" role="alert">
              {load.message}
            </p>
          )}

          <form className="studio__fields" onSubmit={(e) => e.preventDefault()} noValidate>
            <div className="studio__field">
              <label htmlFor={slugId} className="field-label">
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
              <label htmlFor={titleFieldId} className="field-label">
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
              <label htmlFor={tagsId} className="field-label">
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
                  className="studio__tab"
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
              <BundlePreview draft={draft} />
            )}
          </div>
        </div>

        <footer className="studio__foot">
          <p className="studio__summary">{summary}</p>
          {saveError && (
            <p className="studio__notice" role="alert">
              {saveError}
            </p>
          )}
          {confirmOverwrite && (
            <div className="studio__confirm" role="alert">
              <span>
                A drop named <span className="mono">{draft.slug}</span> exists — overwrite?
              </span>
              <button
                type="button"
                className="btn-secondary studio__confirm-btn"
                onClick={() => setConfirmOverwrite(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary studio__confirm-btn"
                onClick={() => {
                  setConfirmOverwrite(false);
                  void save();
                }}
              >
                Overwrite
              </button>
            </div>
          )}
          {confirmDiscard && (
            <div className="studio__confirm" role="alert">
              <span>Discard unsaved changes?</span>
              <button type="button" className="btn-secondary studio__confirm-btn" onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </button>
              <button type="button" className="btn-secondary studio__confirm-btn studio__danger" onClick={onClose}>
                Discard
              </button>
            </div>
          )}
          <div className="studio__actions">
            <button type="button" className="btn-quiet" onClick={requestClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary studio__save"
              disabled={!formValid || loading || saving}
              onClick={onSaveClick}
            >
              {saving ? (
                <>
                  <motion.span
                    className="studio__spinner"
                    aria-hidden="true"
                    animate={reduce ? undefined : { rotate: 360 }}
                    transition={reduce ? undefined : { repeat: Infinity, duration: 0.9, ease: 'linear' }}
                  />
                  Saving
                </>
              ) : (
                'Save drop'
              )}
            </button>
          </div>
        </footer>
      </motion.aside>
    </>
  );
}
