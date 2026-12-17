import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { formatDateTime, formatRelative } from '../lib/format';
import type { ModeServed, PullLog } from '../lib/types';
import './PullLedger.css';

const INITIAL_ROWS = 25;
const MAX_ROWS = 100;
const STAGGER = 0.03;
const STAGGER_CAP = 20;

export interface PullLedgerProps {
  /** null while loading. */
  recent: PullLog[] | null;
}

const MODE_LABEL: Record<ModeServed, string> = {
  'md-only': 'MD-ONLY',
  'dynamic-write': 'DYNAMIC',
};

export function PullLedger({ recent }: PullLedgerProps) {
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  if (recent === null) {
    return (
      <div className="ledger__empty hairline-card">
        <p className="ledger__empty-text">Loading pulls…</p>
      </div>
    );
  }

  if (recent.length === 0) {
    return (
      <div className="ledger__empty hairline-card">
        <p className="ledger__empty-text">
          No pulls yet. Share <code className="mono ledger__cmd">{'irm <origin>/<slug> | iex'}</code> to get
          started.
        </p>
      </div>
    );
  }

  const rows = recent.slice(0, MAX_ROWS);
  const visible = expanded ? rows : rows.slice(0, INITIAL_ROWS);
  const hiddenCount = rows.length - visible.length;

  return (
    <div className="ledger">
      <div className="ledger__head label" aria-hidden="true">
        <span>Time</span>
        <span>Drop</span>
        <span>Mode</span>
        <span>Client</span>
      </div>

      <ul className="ledger__list hairline-card">
        {visible.map((row, i) => {
          const delay = !reduce && i < STAGGER_CAP ? i * STAGGER : 0;
          return (
            <motion.li
              key={row.id}
              layout={!reduce}
              className="ledger__row"
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut', delay }}
            >
              <time
                className="ledger__time mono"
                dateTime={new Date(row.created_at * 1000).toISOString()}
                title={formatDateTime(row.created_at)}
              >
                {formatRelative(row.created_at)}
              </time>
              <span className="ledger__drop mono">
                {row.drop_slug}
              </span>
              <span
                className={`ledger__chip mono ledger__chip--${row.mode_served === 'md-only' ? 'md' : 'dynamic'}`}
              >
                {MODE_LABEL[row.mode_served]}
              </span>
              <span className="ledger__client mono">
                {row.client_type}
              </span>
            </motion.li>
          );
        })}
      </ul>

      {!expanded && hiddenCount > 0 && (
        <button type="button" className="btn-ghost ledger__more mono" onClick={() => setExpanded(true)}>
          Show all {rows.length}
        </button>
      )}
    </div>
  );
}
