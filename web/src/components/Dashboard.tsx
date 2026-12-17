import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SettingsProvider, useSettingsContext } from '../lib/SettingsContext';
import { TelemetryProvider, useTelemetry } from '../lib/TelemetryContext';
import { DropsProvider } from '../lib/DropsContext';
import { StudioProvider } from '../lib/StudioContext';
import { ToastProvider } from '../lib/ToastContext';
import { Masthead } from './Masthead';
import { CommandPill } from './CommandPill';
import { ToggleSwitch } from './ToggleSwitch';
import { KpiGrid } from './KpiGrid';
import { PullChart } from './PullChart';
import { PullLedger } from './PullLedger';
import { DropsIndex } from './DropsIndex';
import { DropStudio } from './studio/DropStudio';
import './Dashboard.css';

export function Dashboard() {
  return (
    <SettingsProvider>
      <TelemetryProvider>
        <DropsProvider>
          <ToastProvider>
            <StudioProvider>
              <DashboardView />
            </StudioProvider>
          </ToastProvider>
        </DropsProvider>
      </TelemetryProvider>
    </SettingsProvider>
  );
}

function DashboardView() {
  const { settings, error, pendingKey, toggle } = useSettingsContext();
  const reduce = useReducedMotion();
  const noticeTransition = reduce ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };
  const paused = settings !== null && settings.public_pulls_enabled === '0';

  const switches = settings ? (
    <>
      <ToggleSwitch
        id="switch-dynamic-write"
        label="Dynamic writes"
        shortLabel="Writes"
        description="When off, pulls write only .md. When on, files also go to ./<code>-files/."
        checked={settings.dynamic_write_enabled === '1'}
        onChange={() => void toggle('dynamic_write_enabled')}
        onText="Isolated files"
        offText="Markdown only"
        onShort="Isolated"
        offShort="MD only"
        onTone="forest"
        offTone="slate"
        pending={pendingKey === 'dynamic_write_enabled'}
      />
      <ToggleSwitch
        id="switch-public-pulls"
        label="Public access"
        shortLabel="Public"
        description="When paused, every pull returns 'Transfers paused by host.'"
        checked={settings.public_pulls_enabled === '1'}
        onChange={() => void toggle('public_pulls_enabled')}
        onText="Live"
        offText="Paused"
        onTone="forest"
        offTone="amber"
        pending={pendingKey === 'public_pulls_enabled'}
      />
    </>
  ) : (
    <>
      <SwitchSkeleton label="Dynamic writes" />
      <SwitchSkeleton label="Public access" />
    </>
  );

  return (
    <div className="dash">
      <Masthead switches={switches} />

      {/* One notice area under the top bar. It pushes content down; it never overlaps it. */}
      <AnimatePresence initial={false}>
        {(error || paused) && (
          <motion.div
            key="notice"
            role="status"
            className="dash__notice"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={noticeTransition}
          >
            {error ? (
              <p className="dash__notice-text">{error}</p>
            ) : (
              <div className="dash__notice-row">
                <p className="dash__notice-text">
                  Pulls are paused. Anyone running a pull command gets &quot;Transfers paused by host.&quot;
                </p>
                <button
                  type="button"
                  className="btn-secondary dash__resume"
                  disabled={pendingKey === 'public_pulls_enabled'}
                  onClick={() => void toggle('public_pulls_enabled')}
                >
                  Resume pulls
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="dash__main">
        <div className="dash__command">
          <span className="dash__command-label">Recipients can pick from a menu:</span>
          <CommandPill />
        </div>

        <section className="dash__section" aria-labelledby="dash-overview">
          <div className="dash__head">
            <h2 id="dash-overview" className="section-title">
              Overview
            </h2>
            <RefreshControl />
          </div>
          <KpiGrid />
        </section>

        <section className="dash__section" aria-labelledby="dash-pulls">
          <h2 id="dash-pulls" className="section-title">
            Pulls · last 14 days
          </h2>
          <PullChartSection />
        </section>

        <DropsIndex />

        <section className="dash__section" aria-labelledby="dash-ledger">
          <h2 id="dash-ledger" className="section-title">
            Pull activity
          </h2>
          <PullLedgerSection />
        </section>
      </main>

      <DropStudio />
    </div>
  );
}

function PullChartSection() {
  const { data } = useTelemetry();
  return <PullChart series={data ? data.series : null} />;
}

function PullLedgerSection() {
  const { data } = useTelemetry();
  return <PullLedger recent={data ? data.recent.slice(0, 100) : null} />;
}

function formatAgo(ms: number, now: number): string {
  const s = Math.max(0, Math.floor((now - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

function RefreshControl() {
  const { refresh, updatedAt } = useTelemetry();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const onClick = async () => {
    setBusy(true);
    try {
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dash__refresh">
      <span className="meta dash__updated" aria-live="polite">
        {updatedAt === null ? 'Not loaded yet' : `Updated ${formatAgo(updatedAt, now)}`}
      </span>
      <button type="button" className="btn-secondary dash__refresh-btn" onClick={onClick} disabled={busy}>
        {busy ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  );
}

/** Placeholder shown until settings load: disabled track and a muted dash. */
function SwitchSkeleton({ label }: { label: string }) {
  return (
    <div className="toggle" aria-busy="true">
      <span className="dash__skeleton-track" aria-hidden="true" />
      <span className="toggle__text">
        <span className="toggle__label">{label}</span>
        <span className="toggle__sep" aria-hidden="true">
          ·
        </span>
        <span className="toggle__status dash__skeleton-dash">—</span>
      </span>
    </div>
  );
}
