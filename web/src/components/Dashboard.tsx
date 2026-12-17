import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SettingsProvider, useSettingsContext } from '../lib/SettingsContext';
import { TelemetryProvider } from '../lib/TelemetryContext';
import { DropsProvider } from '../lib/DropsContext';
import { StudioProvider } from '../lib/StudioContext';
import { ToastProvider } from '../lib/ToastContext';
import { Masthead } from './Masthead';
import { ToggleSwitch } from './ToggleSwitch';
import { DropsIndex } from './DropsIndex';
import { ActivitySection } from './activity/ActivitySection';
import { UsageLine } from './usage/UsageLine';
import { ReportsSection } from './reports/ReportsSection';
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
        <UsageLine />
        <DropsIndex />
        <ActivitySection />
        <ReportsSection />
      </main>

      <DropStudio />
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
