import type { ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { useSettingsContext } from '../lib/SettingsContext';
import { useTelemetry } from '../lib/TelemetryContext';
import { AnimatedNumber } from './AnimatedNumber';
import './KpiGrid.css';

export function KpiGrid() {
  const reduce = useReducedMotion();
  const { data } = useTelemetry();
  const { settings } = useSettingsContext();

  const dynamic = settings ? settings.dynamic_write_enabled === '1' : null;

  const container: Variants = {
    hidden: {},
    show: {
      transition: reduce ? { duration: 0 } : { staggerChildren: 0.06 },
    },
  };
  const item: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, y: 10 },
    show: {
      opacity: 1,
      y: 0,
      transition: reduce ? { duration: 0 } : { duration: 0.4, ease: 'easeOut' },
    },
  };

  const activeDrops = data?.kpis.active_drops ?? null;

  return (
    <motion.div
      className="kpi-grid"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <KpiCard
        variants={item}
        label="Active drops"
        value={activeDrops === null ? <Placeholder /> : <AnimatedNumber value={activeDrops} />}
        caption={
          activeDrops === 0 ? 'No drops yet — create one in Drop Studio.' : 'Drops currently live.'
        }
      />
      <KpiCard
        variants={item}
        label="Total pulls"
        value={data ? <AnimatedNumber value={data.kpis.total_pulls} /> : <Placeholder />}
        caption="Every pull across all drops."
      />
      <KpiCard
        variants={item}
        label="Files stored"
        value={data ? <AnimatedNumber value={data.kpis.files_stored} /> : <Placeholder />}
        caption="Files held in your drops."
      />
      <KpiCard
        variants={item}
        label="Active mode"
        value={
          dynamic === null ? (
            <Placeholder />
          ) : (
            <ModeValue dynamic={dynamic} />
          )
        }
        caption={
          dynamic === null
            ? 'Loading mode…'
            : dynamic
              ? 'Files go to ./<slug>-files/'
              : 'Pulls write <slug>.md only'
        }
      />
    </motion.div>
  );
}

interface KpiCardProps {
  variants: Variants;
  label: string;
  value: ReactNode;
  caption: string;
}

function KpiCard({ variants, label, value, caption }: KpiCardProps) {
  return (
    <motion.article className="kpi hairline-card" variants={variants}>
      <h3 className="label kpi__label">{label}</h3>
      <div className="kpi__value">{value}</div>
      <p className="kpi__caption">{caption}</p>
    </motion.article>
  );
}

function ModeValue({ dynamic }: { dynamic: boolean }) {
  const tone = dynamic ? 'var(--forest)' : 'var(--slate)';
  return (
    <span className="kpi__mode mono" style={{ color: tone }}>
      <span className="kpi__dot" aria-hidden="true" style={{ background: tone }} />
      {dynamic ? 'DYNAMIC' : 'MD-ONLY'}
    </span>
  );
}

function Placeholder() {
  return (
    <span className="mono kpi__placeholder">
      —
    </span>
  );
}
