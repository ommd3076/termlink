import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ApiError, isUnauthorized } from '../../lib/api';
import { useApi } from '../../lib/ApiContext';
import { describeCodeError } from '../../lib/codes';
import { dropCommands } from '../../lib/dropCommands';
import { useDrops } from '../../lib/DropsContext';
import { useStudio } from '../../lib/StudioContext';
import { useTelemetry } from '../../lib/TelemetryContext';
import { useToast } from '../../lib/ToastContext';
import { formatBytes } from '../../lib/format';
import type { DropInput } from '../../lib/types';
import { CopyButton } from '../CopyButton';
import { Icon } from '../ui/Icon';
import { BundlePreview } from './BundlePreview';
import { FilesTab } from './FilesTab';
import { useStudioDraft, type StudioDraft } from './useStudioDraft';
import './DropStudio.css';

/** Mirrors worker LIMITS (worker/src/validate.ts). Keep in sync. */
const TITLE_MAX = 120;
const TAGS_MAX = 200;
const SAVE_FALLBACK = "Couldn't save this drop. Try again.";
const NEW_CODE_FAILED = "Couldn't get a new code. Try again.";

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

/** Where the code of a new drop stands. */
type CodeStatus = 'loading' | 'ready' | 'failed';

function StudioPanel({ editingSlug, onClose }: StudioPanelProps) {
  const reduce = useReducedMotion();
  const ids = useId();
  const titleId = `${ids}-title`;
  const codeId = `${ids}-code`;
  const codeHintId = `${ids}-code-hint`;
  const titleFieldId = `${ids}-title-field`;
  const tagsId = `${ids}-tags`;
  const panelRef = useRef<HTMLElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const isEdit = editingSlug !== null;
  const { draft, setDraft, load, dirty, issueCode } = useStudioDraft(editingSlug);
  const { api, signOut } = useApi();
  const { refresh: refreshDrops } = useDrops();
  const telemetry = useTelemetry();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('files');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [codeStatus, setCodeStatus] = useState<CodeStatus>(isEdit ? 'ready' : 'loading');
  const [codeNote, setCodeNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const dropRef = useRef<((files: File[]) => Promise<void>) | null>(null);

  const loading = load.status === 'loading';
  const codeError = isEdit ? null : describeCodeError(draft.slug);
  const titleLength = draft.title.trim().length;
  const titleValid = titleLength >= 1 && titleLength <= TITLE_MAX;
  const tagsValid = draft.tags.length <= TAGS_MAX;
  const formValid = codeError === null && titleValid && tagsValid && codeStatus !== 'loading';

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

  // A new drop starts with a server-issued code. A failure leaves the field empty.
  useEffect(() => {
    if (isEdit) return;
    let cancelled = false;
    api
      .newCode()
      .then((code) => {
        if (cancelled) return;
        issueCode(code, true);
        setCodeStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) {
          signOut();
          return;
        }
        setCodeStatus('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [api, isEdit, issueCode, signOut]);

  // Move focus into the drawer once the form is usable.
  useEffect(() => {
    if (loading) return;
    const target = isEdit ? titleRef.current : codeRef.current;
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

  const regenerateCode = () => {
    setCodeStatus('loading');
    setCodeNote(null);
    api
      .newCode()
      .then((code) => {
        issueCode(code);
        setCodeStatus('ready');
      })
      .catch((err: unknown) => {
        if (isUnauthorized(err)) {
          signOut();
          return;
        }
        setCodeStatus('ready');
        setCodeNote(NEW_CODE_FAILED);
      });
  };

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
      // Edit replaces the stored drop. Create lets the server issue a code when none was given.
      const saved = isEdit
        ? await api.putDrop(draft.slug, input)
        : await api.createDrop(draft.slug ? { ...input, slug: draft.slug } : input);
      toast.show(`Saved drop ${saved.slug}`);
      void refreshDrops();
      void telemetry.refresh();
      onClose();
    } catch (err: unknown) {
      if (isUnauthorized(err)) {
        signOut();
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        setSaveError(`Code ${draft.slug} is taken — pick another or press New code.`);
      } else {
        setSaveError(err instanceof ApiError && err.message ? err.message : SAVE_FALLBACK);
      }
      setSaving(false);
    }
  };

  const onCodeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value.toLowerCase().replace(/\s+/g, '-');
    setDraft((d: StudioDraft) => ({ ...d, slug: next }));
  };

  const titleHint = draft.title !== '' && !titleValid ? `Title must be 1–${TITLE_MAX} characters.` : null;
  const tagsHint = !tagsValid ? `Tags must be ${TAGS_MAX} characters or fewer.` : null;

  // What the code hint says, in priority order: a problem, a notice, a fallback, the pull command.
  let codeHint: { tone: 'amber' | 'muted'; node: ReactNode } | null = null;
  if (!isEdit) {
    if (codeError) codeHint = { tone: 'amber', node: codeError };
    else if (codeNote) codeHint = { tone: 'amber', node: codeNote };
    else if (codeStatus === 'failed' && draft.slug === '')
      codeHint = { tone: 'muted', node: 'A code will be assigned when you save' };
    else if (draft.slug !== '')
      codeHint = {
        tone: 'muted',
        node: (
          <>
            Recipients run <span className="mono">{dropCommands(window.location.origin, draft.slug).powershell}</span>
          </>
        ),
      };
  }

  const includedFiles = draft.files.filter((f) => f.included);
  const includedBytes = includedFiles.reduce((sum, f) => sum + f.size_bytes, 0);
  const servedName = `${draft.slug || '<code>'}.md`;
  const summary =
    draft.customMarkdown !== null
      ? `Markdown · ${formatBytes(includedBytes)} → ${servedName}`
      : `${includedFiles.length} ${includedFiles.length === 1 ? 'file' : 'files'} · ${formatBytes(includedBytes)} → ${servedName}`;

  // Files dropped anywhere in the drawer go to the Files tab. Other drops are ignored.
  const hasFiles = (e: DragEvent<HTMLElement>) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  const onPanelDragOver = (e: DragEvent<HTMLElement>) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (tab === 'files' && !dragging) setDragging(true);
  };
  const onPanelDragLeave = (e: DragEvent<HTMLElement>) => {
    const next = e.relatedTarget;
    if (next instanceof Node && e.currentTarget.contains(next)) return;
    setDragging(false);
  };
  const onPanelDrop = (e: DragEvent<HTMLElement>) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    setDragging(false);
    if (tab === 'files') void dropRef.current?.(Array.from(e.dataTransfer.files));
  };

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
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.2 }}
      />
      <motion.aside
        ref={panelRef}
        className={`studio${dragging ? ' is-dragging' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={panelMotion.initial}
        animate={panelMotion.animate}
        exit={panelMotion.exit}
        transition={panelTransition}
        onDragOver={onPanelDragOver}
        onDragLeave={onPanelDragLeave}
        onDrop={onPanelDrop}
      >
        <header className="studio__head">
          <h2 id={titleId} className="studio__title">
            {isEdit ? (
              <>
                Drop <span className="mono studio__slug">{editingSlug}</span>
              </>
            ) : (
              'New drop'
            )}
          </h2>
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
            <div className="studio__field studio__field--wide">
              <label htmlFor={codeId} className="field-label">
                Code
              </label>
              {isEdit ? (
                <div className="studio__code-row">
                  <span id={codeId} className="mono studio__code">
                    {draft.slug}
                  </span>
                  <CopyButton
                    text={dropCommands(window.location.origin, draft.slug).powershell}
                    label="Copy pull command"
                  />
                </div>
              ) : (
                <div className="studio__code-row">
                  <input
                    id={codeId}
                    ref={codeRef}
                    type="text"
                    className="mono studio__input studio__code-input"
                    value={draft.slug}
                    placeholder={codeStatus === 'loading' ? '…' : ''}
                    onChange={onCodeChange}
                    disabled={loading}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={codeError !== null}
                    aria-describedby={codeHint ? codeHintId : undefined}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="New code"
                    title="New code"
                    onClick={regenerateCode}
                    disabled={codeStatus === 'loading' || loading}
                  >
                    <Icon name="refresh" />
                  </button>
                </div>
              )}
              {codeHint && (
                <p
                  id={codeHintId}
                  className={codeHint.tone === 'amber' ? 'studio__hint' : 'studio__hint studio__hint--muted'}
                >
                  {codeHint.node}
                </p>
              )}
            </div>

            <div className="studio__field studio__field--wide">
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
              <FilesTab draft={draft} setDraft={setDraft} dropRef={dropRef} />
            ) : (
              <BundlePreview draft={draft} />
            )}
          </div>
        </div>

        <footer className="studio__foot">
          {saveError && (
            <p className="studio__notice" role="alert">
              {saveError}
            </p>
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
          <div className="studio__bar">
            <p className="studio__summary">{summary}</p>
            <div className="studio__actions">
              <button type="button" className="btn-quiet" onClick={requestClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary studio__save"
                disabled={!formValid || loading || saving}
                onClick={() => void save()}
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
          </div>
        </footer>
      </motion.aside>
    </>
  );
}
