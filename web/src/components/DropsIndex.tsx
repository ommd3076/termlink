import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDrops } from '../lib/DropsContext';
import { dropCommands } from '../lib/dropCommands';
import { dropFacts } from '../lib/dropFacts';
import { useStudio } from '../lib/StudioContext';
import {
  DEFAULT_DROP_VIEW,
  applyDropView,
  type DropFilter,
  type DropSort,
  type OwnerFilter,
} from '../lib/dropFilters';
import type { DropDetail, DropPatch, DropSummary, OwnerKind } from '../lib/types';
import { CopyButton, writeClipboard } from './CopyButton';
import { Icon } from './ui/Icon';
import { Menu, type MenuEntry } from './ui/Menu';
import { Toast } from './Toast';
import { DropInspect } from './DropInspect';
import './DropsIndex.css';

const SEARCH_DEBOUNCE_MS = 120;
const SKELETON_ROWS = 3;
const SHELL_COPY_MS = 1600;

const FILTERS: { id: DropFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'files', label: 'Files' },
  { id: 'markdown', label: 'Markdown' },
];

const OWNERS: { id: OwnerFilter; label: string }[] = [
  { id: 'all', label: 'All owners' },
  { id: 'admin', label: 'Admin' },
  { id: 'guest', label: 'Guests' },
  { id: 'user', label: 'Users' },
];

const OWNER_LABEL: Record<OwnerKind, string> = { admin: 'Admin', user: 'User', guest: 'Guest' };

const SORTS: { id: DropSort; label: string }[] = [
  { id: 'updated', label: 'Recently updated' },
  { id: 'pulls', label: 'Most pulled' },
  { id: 'size', label: 'Largest' },
  { id: 'slug', label: 'Code' },
];

export function DropsIndex() {
  const { drops, loading, error, refresh, remove, update } = useDrops();
  const { openStudio } = useStudio();
  const reduce = useReducedMotion();

  const [query, setQuery] = useState(DEFAULT_DROP_VIEW.query);
  const [filter, setFilter] = useState<DropFilter>(DEFAULT_DROP_VIEW.filter);
  const [sort, setSort] = useState<DropSort>(DEFAULT_DROP_VIEW.sort);
  const [owner, setOwner] = useState<OwnerFilter>(DEFAULT_DROP_VIEW.owner ?? 'all');
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  const visible = useMemo(
    () => (drops ? applyDropView(drops, { query: debouncedQuery, filter, sort, owner }) : null),
    [drops, debouncedQuery, filter, sort, owner],
  );

  const total = drops?.length ?? null;
  const shown = visible?.length ?? null;
  const countText =
    total === null ? '—' : shown === total ? String(total) : `${shown} of ${total}`;

  const noticeTransition = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 26 };

  const clearView = () => {
    setQuery('');
    setFilter('all');
  };

  return (
    <section className="drops" aria-labelledby="dash-drops">
      <div className="drops__head">
        <div className="drops__title-row">
          <h2 id="dash-drops" className="section-title">
            Drops
          </h2>
          <span className="drops__count">{countText}</span>
        </div>
        <div className="drops__head-end">
          <Toast />
          <button type="button" className="btn-primary drops__new" onClick={() => openStudio()}>
            <Icon name="plus" />
            New drop
          </button>
        </div>
      </div>

      <ListCommand />

      <AnimatePresence initial={false}>
        {error && drops !== null && (
          <motion.div
            key="drops-notice"
            role="status"
            className="drops__notice"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={noticeTransition}
          >
            <p className="drops__notice-text">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {drops !== null && drops.length > 0 && (
        <div className="drops__toolbar">
          <label className="visually-hidden" htmlFor="drops-search">
            Search drops
          </label>
          <input
            id="drops-search"
            type="search"
            className="drops__search"
            placeholder="Search by code, title or tag"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="drops__segment" role="group" aria-label="Filter drops">
            {FILTERS.map((f) => {
              const selected = f.id === filter;
              return (
                <button
                  key={f.id}
                  type="button"
                  className="drops__seg"
                  aria-pressed={selected}
                  onClick={() => setFilter(f.id)}
                >
                  {selected && (
                    <motion.span
                      layoutId="drops-filter-indicator"
                      className="drops__seg-indicator"
                      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="drops__seg-text">{f.label}</span>
                </button>
              );
            })}
          </div>

          <label className="visually-hidden" htmlFor="drops-owner">
            Filter by owner
          </label>
          <select
            id="drops-owner"
            className="drops__sort"
            value={owner}
            onChange={(e) => setOwner(e.target.value as OwnerFilter)}
          >
            {OWNERS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>

          <label className="visually-hidden" htmlFor="drops-sort">
            Sort drops
          </label>
          <select
            id="drops-sort"
            className="drops__sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as DropSort)}
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <DropsBody
        drops={drops}
        visible={visible}
        loading={loading}
        error={error}
        query={query}
        onRetry={() => void refresh()}
        onNew={() => openStudio()}
        onClear={clearView}
        onRemove={(slug) => void remove(slug)}
        onUpdate={(slug, patch) => void update(slug, patch)}
      />
    </section>
  );
}

/** The origin-level commands for recipients who pick from the list, rather than a drop's own command. */
function ListCommand() {
  const origin = window.location.origin;
  const pull = `irm ${origin} | iex`;
  const shell = `curl -sL ${origin} | sh`;
  return (
    <div className="drops__cmdline">
      <span className="drops__cmdline-label">Recipients can also pick from a list:</span>
      <code className="mono drops__cmdline-code">{pull}</code>
      <CopyButton compact label="Copy list command" text={pull} />
      <span className="drops__sep" aria-hidden="true">
        ·
      </span>
      <ShellCopyButton text={shell} />
    </div>
  );
}

/** Quiet text button that copies the shell variant and confirms in place. */
function ShellCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), SHELL_COPY_MS);
    return () => window.clearTimeout(id);
  }, [copied]);

  const onClick = async () => {
    if (await writeClipboard(text)) setCopied(true);
  };

  return (
    <button type="button" className="btn-quiet drops__shell-copy" onClick={onClick}>
      {copied ? 'Copied' : 'Shell version'}
    </button>
  );
}

interface DropsBodyProps {
  drops: DropSummary[] | null;
  visible: DropSummary[] | null;
  loading: boolean;
  error: string | null;
  query: string;
  onRetry: () => void;
  onNew: () => void;
  onClear: () => void;
  onRemove: (slug: string) => void;
  onUpdate: (slug: string, patch: DropPatch) => void;
}

function DropsBody({ drops, visible, loading, error, query, onRetry, onNew, onClear, onRemove, onUpdate }: DropsBodyProps) {
  if (drops === null) {
    if (error) {
      return (
        <div className="drops__empty hairline-card">
          <p className="drops__empty-text">{error}</p>
          <button type="button" className="btn-secondary drops__empty-btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      );
    }
    return <DropsSkeleton />;
  }

  if (drops.length === 0) {
    return (
      <div className="drops__empty hairline-card">
        <p className="drops__empty-text">No drops yet.</p>
        <button type="button" className="btn-primary drops__empty-btn" onClick={onNew}>
          New drop
        </button>
      </div>
    );
  }

  if (visible === null || visible.length === 0) {
    return (
      <div className="drops__empty hairline-card">
        <p className="drops__empty-text">
          No drops match {query.trim() ? <>&ldquo;{query.trim()}&rdquo;</> : 'this filter'}.
        </p>
        <button type="button" className="btn-quiet drops__empty-btn" onClick={onClear}>
          Clear search
        </button>
      </div>
    );
  }

  return <DropsList rows={visible} onRemove={onRemove} onUpdate={onUpdate} />;
}

function DropsSkeleton() {
  return (
    <div className="drops__list hairline-card" aria-busy="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div key={i} className="drops__row drops__row--skeleton" aria-hidden="true">
          <span className="drops__bar drops__bar--slug" />
          <span className="drops__bar drops__bar--title" />
        </div>
      ))}
    </div>
  );
}

interface DropsListProps {
  rows: DropSummary[];
  onRemove: (slug: string) => void;
  onUpdate: (slug: string, patch: DropPatch) => void;
}

function DropsList({ rows, onRemove, onUpdate }: DropsListProps) {
  const [inspectSlug, setInspectSlug] = useState<string | null>(null);
  const [confirmSlug, setConfirmSlug] = useState<string | null>(null);
  const detailCache = useRef(new Map<string, DropDetail>()).current;

  return (
    <div className="drops__list hairline-card">
      <AnimatePresence initial={false}>
        {rows.map((drop) => (
          <DropRow
            key={drop.slug}
            drop={drop}
            inspecting={inspectSlug === drop.slug}
            onToggleInspect={() => setInspectSlug((cur) => (cur === drop.slug ? null : drop.slug))}
            detailCache={detailCache}
            confirming={confirmSlug === drop.slug}
            onAskDelete={() => setConfirmSlug(drop.slug)}
            onCancelDelete={() => setConfirmSlug(null)}
            onConfirmDelete={() => {
              setConfirmSlug(null);
              onRemove(drop.slug);
            }}
            onUpdate={(patch) => onUpdate(drop.slug, patch)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Elements that handle their own clicks. A click on anything else in the row toggles Inspect. */
const INTERACTIVE = 'button, a, input, select, pre, [role="menu"]';

interface DropRowProps {
  drop: DropSummary;
  inspecting: boolean;
  onToggleInspect: () => void;
  detailCache: Map<string, DropDetail>;
  confirming: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onUpdate: (patch: DropPatch) => void;
}

function DropRow({
  drop,
  inspecting,
  onToggleInspect,
  detailCache,
  confirming,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
  onUpdate,
}: DropRowProps) {
  const reduce = useReducedMotion();
  const { openStudio } = useStudio();
  const commands = dropCommands(window.location.origin, drop.slug);
  const panelId = `drop-panel-${drop.slug}`;
  const panelTransition = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 300, damping: 32 };
  const facts = dropFacts(drop);

  const menuItems: MenuEntry[] = [
    {
      id: 'shell',
      label: 'Copy shell command',
      icon: 'terminal',
      onSelect: () => void writeClipboard(commands.posix),
    },
    {
      id: 'md',
      label: 'Open .md',
      icon: 'external-link',
      onSelect: () => window.open(commands.markdown, '_blank', 'noopener,noreferrer'),
    },
    { id: 'inspect', label: inspecting ? 'Hide details' : 'Inspect', icon: 'eye', onSelect: onToggleInspect },
    { id: 'edit', label: 'Edit', icon: 'edit', onSelect: () => openStudio(drop.slug) },
    {
      id: 'keep',
      label: drop.keep_forever ? 'Allow expiry' : 'Keep forever',
      onSelect: () => onUpdate({ keep_forever: !drop.keep_forever }),
    },
    { id: 'hide', label: drop.hidden ? 'Unhide' : 'Hide', icon: 'eye', onSelect: () => onUpdate({ hidden: !drop.hidden }) },
    { kind: 'separator', id: 'sep' },
    { id: 'delete', label: 'Delete', icon: 'trash', tone: 'danger', onSelect: onAskDelete },
  ];

  const onRowClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    onToggleInspect();
  };

  return (
    <motion.div
      layout={!reduce}
      className="drops__row"
      onClick={onRowClick}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={
        reduce
          ? { opacity: 0, transition: { duration: 0 } }
          : { opacity: 0, x: -12, height: 0, transition: { duration: 0.22, ease: 'easeIn' } }
      }
      transition={reduce ? { duration: 0 } : { duration: 0.15, ease: 'easeOut' }}
    >
      <div className="drops__cells">
        <button
          type="button"
          className="drops__open"
          aria-expanded={inspecting}
          aria-controls={panelId}
          onClick={onToggleInspect}
        >
          <span className="drops__line">
            <span className="drops__code mono">{drop.slug}</span>
            {drop.owner_kind && <span className="drops__owner">{OWNER_LABEL[drop.owner_kind]}</span>}
            {drop.hidden && <span className="drops__hidden">Hidden</span>}
            {drop.title && <span className="drops__title">{drop.title}</span>}
          </span>
          <span className="drops__facts">{facts}</span>
        </button>

        <div className="drops__actions">
          <AnimatePresence mode="wait" initial={false}>
            {confirming ? (
              <DeleteConfirm
                key="confirm"
                slug={drop.slug}
                onCancel={onCancelDelete}
                onConfirm={onConfirmDelete}
              />
            ) : (
              <motion.div
                key="actions"
                className="drops__action-group"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={reduce ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
              >
                <CopyButton label="Copy command" text={commands.powershell} />
                <Menu label={`More actions for drop ${drop.slug}`} items={menuItems} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {inspecting && (
          <motion.div
            key="panel"
            id={panelId}
            className="drops__panel"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={panelTransition}
          >
            <DropInspect
              slug={drop.slug}
              cacheKey={`${drop.slug}:${drop.updated_at}`}
              cache={detailCache}
              commands={commands}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

interface DeleteConfirmProps {
  slug: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Inline, two-step confirm for deleting a drop. Focuses the destructive action; Escape cancels. */
function DeleteConfirm({ slug, onCancel, onConfirm }: DeleteConfirmProps) {
  const reduce = useReducedMotion();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <motion.div
      className="drops__confirm"
      role="group"
      aria-label={`Confirm delete ${slug}`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
      transition={reduce ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
    >
      <p className="drops__confirm-text">
        Delete <span className="mono drops__confirm-code">{slug}</span>? Its pull command will stop working.
      </p>
      <div className="drops__confirm-actions">
        <button type="button" className="btn-quiet drops__act" onClick={onCancel}>
          Cancel
        </button>
        <button
          ref={confirmRef}
          type="button"
          className="btn-secondary drops__act drops__danger"
          onClick={onConfirm}
        >
          Delete
        </button>
      </div>
    </motion.div>
  );
}
