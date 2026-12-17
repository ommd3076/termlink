import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SettingsProvider, useSettingsContext } from '../lib/SettingsContext';
import { TelemetryProvider } from '../lib/TelemetryContext';
import { Masthead } from './Masthead';
import { CommandPill } from './CommandPill';
import { ToggleSwitch } from './ToggleSwitch';
import { KpiGrid } from './KpiGrid';
import { PullChart } from './PullChart';
import { useTelemetry } from '../lib/TelemetryContext';
import './Dashboard.css';

export function Dashboard() {
  return (
    <SettingsProvider>
      <TelemetryProvider>
        <DashboardView />
      </TelemetryProvider>
    </SettingsProvider>
  );
}

function DashboardView() {
  const { settings, error, pendingKey, toggle } = useSettingsContext();
  const reduce = useReducedMotion();
  const noticeTransition = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 26 };

  const switches = settings ? (
    <>
      <ToggleSwitch
        id="switch-dynamic-write"
        label="Dynamic file writing"
        checked={settings.dynamic_write_enabled === '1'}
        onChange={() => void toggle('dynamic_write_enabled')}
        onText="ACTIVE · ISOLATED"
        offText="HALTED · MD-ONLY"
        onTone="forest"
        offTone="slate"
        pending={pendingKey === 'dynamic_write_enabled'}
      />
      <ToggleSwitch
        id="switch-public-pulls"
        label="Public access"
        checked={settings.public_pulls_enabled === '1'}
        onChange={() => void toggle('public_pulls_enabled')}
        onText="LIVE"
        offText="PAUSED"
        onTone="forest"
        offTone="amber"
        pending={pendingKey === 'public_pulls_enabled'}
      />
    </>
  ) : (
    <>
      <SwitchSkeleton label="Dynamic file writing" />
      <SwitchSkeleton label="Public access" />
    </>
  );

  return (
    <div className="dash">
      <Masthead command={<CommandPill />} switches={switches} />

      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            key="notice"
            role="status"
            className="dash__notice"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={noticeTransition}
          >
            <p className="dash__notice-text">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="dash__main">
        <section className="dash__section" aria-labelledby="dash-overview">
          <h2 id="dash-overview" className="label">
            Overview
          </h2>
          <KpiGrid />
        </section>

        <section className="dash__section" aria-labelledby="dash-pulls">
          <h2 id="dash-pulls" className="label">
            Pulls · last 14 days
          </h2>
          <PullChartSection />
        </section>
      </main>
    </div>
  );
}

function PullChartSection() {
  const { data } = useTelemetry();
  return <PullChart series={data ? data.series : null} />;
}

/** Placeholder shown until settings load: disabled track and a muted dash. */
function SwitchSkeleton({ label }: { label: string }) {
  return (
    <div className="toggle" aria-busy="true">
      <span className="dash__skeleton-track" aria-hidden="true" />
      <div className="toggle__text">
        <span className="label toggle__label">{label}</span>
        <span className="toggle__status mono dash__skeleton-dash">—</span>
      </div>
    </div>
  );
}
