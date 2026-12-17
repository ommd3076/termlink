import { useEffect, useState } from 'react';
import { useTelemetry } from '../../lib/TelemetryContext';
import { updatedLabel } from '../../lib/activity';
import { PullChart } from './PullChart';
import { RecentPulls } from './RecentPulls';
import { StatsLine } from './StatsLine';
import './ActivitySection.css';

/** The one activity section: heading and refresh, figures, chart, recent pulls. */
export function ActivitySection() {
  const { data, updatedAt, refresh } = useTelemetry();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const onRefresh = async () => {
    setBusy(true);
    try {
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="activity" aria-labelledby="activity-title">
      <div className="activity__head">
        <h2 id="activity-title" className="section-title">
          Activity
        </h2>
        <div className="activity__refresh">
          <span className="meta">{updatedLabel(updatedAt, now)}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Refresh activity"
            onClick={onRefresh}
            disabled={busy}
          >
            <RefreshIcon spinning={busy} />
          </button>
        </div>
      </div>

      <StatsLine />
      <PullChart series={data ? data.series : null} />
      <RecentPulls recent={data ? data.recent : null} />
    </section>
  );
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      className={`activity__icon${spinning ? ' is-spinning' : ''}`}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" />
      <path d="M13.5 2.5v3h-3" />
    </svg>
  );
}
