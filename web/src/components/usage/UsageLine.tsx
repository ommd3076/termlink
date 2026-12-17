import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApi } from '../../lib/ApiContext';
import { isUnauthorized } from '../../lib/api';
import { formatBytes } from '../../lib/format';
import { formatCount, levelForPercent, meterPercent } from '../../lib/usage';
import type { Usage, UsageLevel, UsageMeter } from '../../lib/types';
import './UsageLine.css';

type Loaded = { state: 'loading' } | { state: 'ready'; usage: Usage } | { state: 'error' };

const LEVEL_LABEL: Record<Exclude<UsageLevel, 'ok'>, string> = {
  warn: 'Nearing the free limit',
  brake: 'Brake on: uploads paused',
};

/**
 * One compact row of four meters under the top bar: requests, writes, reads
 * and storage against the 80% budget caps. Warn and brake states use amber.
 */
export function UsageLine() {
  const { api, signOut } = useApi();
  const reduce = useReducedMotion();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });

  useEffect(() => {
    let cancelled = false;
    api
      .usage()
      .then((usage) => {
        if (!cancelled) setLoaded({ state: 'ready', usage });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) {
          signOut();
          return;
        }
        setLoaded({ state: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [api, signOut]);

  if (loaded.state === 'error') {
    return <p className="usage usage--muted">Usage unavailable right now.</p>;
  }
  if (loaded.state === 'loading') {
    return <p className="usage usage--muted" aria-busy="true">Loading usage…</p>;
  }

  const { usage } = loaded;
  const meters: { key: string; label: string; meter: UsageMeter; storage?: boolean }[] = [
    { key: 'requests', label: 'Requests', meter: usage.metrics.worker_requests },
    { key: 'writes', label: 'Writes', meter: usage.metrics.d1_writes },
    { key: 'reads', label: 'Reads', meter: usage.metrics.d1_reads },
    { key: 'storage', label: 'Storage', meter: usage.metrics.storage_bytes, storage: true },
  ];

  return (
    <section className="usage" aria-label="Free-tier usage today">
      {usage.level !== 'ok' && (
        <p className={`usage__state usage__state--${usage.level}`} role="status">
          {LEVEL_LABEL[usage.level]}
        </p>
      )}
      <ul className="usage__meters">
        {meters.map(({ key, label, meter, storage }) => {
          const pct = meterPercent(meter.used, meter.cap);
          const level = levelForPercent(pct);
          const used = storage ? formatBytes(meter.used) : formatCount(meter.used);
          const cap = storage ? formatBytes(meter.cap) : formatCount(meter.cap);
          return (
            <li key={key} className="usage__meter">
              <span className="usage__label">{label}</span>
              <span className="usage__value mono">
                {used} of {cap}
              </span>
              <span className="usage__track" aria-hidden="true">
                <motion.span
                  className={`usage__fill usage__fill--${level}`}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={reduce ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
