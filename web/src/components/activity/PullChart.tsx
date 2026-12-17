import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { clampToBounds, niceMax, ticks } from '../../lib/chartScale';
import type { TelemetryPoint } from '../../lib/types';
import './PullChart.css';

const FALLBACK_WIDTH = 640;
const MOBILE_BREAKPOINT = 520;
const DAYS = 14;
const MARGIN = { top: 12, right: 8, bottom: 28, left: 40 };
const BAR_FILL = 0.6;
const RADIUS = 2;
const STAGGER = 0.035;
const SPRING = { type: 'spring' as const, stiffness: 170, damping: 22 };
const TIP_SPRING = { type: 'spring' as const, stiffness: 400, damping: 32 };
const TIP_W = 156;
const TIP_H = 112;
const TIP_GAP = 8;
const DIM_OPACITY = 0.35;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type PullFilter = 'all' | 'md' | 'dynamic';

const FILTERS: { value: PullFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'md', label: 'Markdown only' },
  { value: 'dynamic', label: 'Isolated' },
];

/** "2026-12-18" to "Dec 18". */
export function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${MONTHS[Number(m) - 1] ?? ''} ${Number(d)}`;
}

export interface PullChartProps {
  /** null while loading: draws the frame without the empty message. */
  series: TelemetryPoint[] | null;
}

/** Stacked 14-day column chart: markdown-only pulls at the base, isolated pulls on top. */
export function PullChart({ series }: PullChartProps) {
  const reduce = useReducedMotion();
  const plotRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(0);
  const [filter, setFilter] = useState<PullFilter>('all');
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    setMeasured(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      setMeasured(Math.floor(entries[0]?.contentRect.width ?? 0));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Tapping anywhere outside the chart dismisses the tooltip.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (plotRef.current && !plotRef.current.contains(e.target as Node)) setActive(null);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  // While a column is active, any sign that the reader moved on clears it:
  // scrolling, the window losing focus, Escape, or the tab being hidden.
  // The listeners exist only while a column is active, so an idle chart adds none.
  const isActive = active !== null;
  useEffect(() => {
    if (!isActive) return;
    const clear = () => setActive(null);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') clear();
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') clear();
    };
    window.addEventListener('scroll', clear, { capture: true, passive: true });
    window.addEventListener('blur', clear);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('scroll', clear, { capture: true });
      window.removeEventListener('blur', clear);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isActive]);

  const width = measured > 0 ? measured : FALLBACK_WIDTH;
  const compact = width < MOBILE_BREAKPOINT;
  const height = compact ? 160 : 180;
  const data = series ?? [];
  const slots = data.length || DAYS;

  const showMd = filter !== 'dynamic';
  const showDyn = filter !== 'md';
  const visibleTotal = (d: TelemetryPoint) => (showMd ? d.md_only : 0) + (showDyn ? d.dynamic_write : 0);

  const peak = Math.max(0, ...data.map(visibleTotal));
  const max = niceMax(peak);
  const innerW = Math.max(1, width - MARGIN.left - MARGIN.right);
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const baseline = MARGIN.top + innerH;
  const band = innerW / slots;
  const barW = band * BAR_FILL;

  const yOf = (v: number) => baseline - (v / max) * innerH;
  const hOf = (v: number) => (v / max) * innerH;
  const centerOf = (i: number) => MARGIN.left + i * band + band / 2;
  const transitionFor = (i: number) => (reduce ? { duration: 0 } : { ...SPRING, delay: i * STAGGER });

  const totals = data.reduce(
    (acc, d) => ({ md: acc.md + d.md_only, dyn: acc.dyn + d.dynamic_write }),
    { md: 0, dyn: 0 },
  );
  const allZero = series !== null && totals.md + totals.dyn === 0;

  const tipData = active !== null ? (data[active] ?? null) : null;
  const tipX = active !== null ? clampToBounds(centerOf(active) - TIP_W / 2, TIP_W, width) : 0;
  const tipY =
    tipData !== null ? clampToBounds(yOf(visibleTotal(tipData)) - TIP_H - TIP_GAP, TIP_H, height) : 0;

  const onPointerEnter = (i: number) => (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse') setActive(i);
  };
  const onPointerLeave = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse') setActive(null);
  };
  const onPointerDown = (i: number) => (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') setActive((prev) => (prev === i ? null : i));
  };
  const onKeyDown = (i: number) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActive((prev) => (prev === i ? null : i));
    } else if (e.key === 'Escape') {
      setActive(null);
    }
  };

  return (
    <div className="pull-chart">
      <div className="pull-chart__controls">
        <div className="pull-chart__filters" role="group" aria-label="Filter pulls by mode">
          {FILTERS.map((f) => {
            const on = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                className={`pull-chart__filter${on ? ' is-active' : ''}`}
                aria-pressed={on}
                onClick={() => setFilter(f.value)}
              >
                {on && (
                  <motion.span
                    layoutId="pull-filter-thumb"
                    className="pull-chart__thumb"
                    aria-hidden="true"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="pull-chart__filter-text">{f.label}</span>
              </button>
            );
          })}
        </div>

        <ul className="pull-chart__legend">
          <li className={`pull-chart__legend-item${filter === 'dynamic' ? ' is-muted' : ''}`}>
            <span className="pull-chart__swatch pull-chart__swatch--md" aria-hidden="true" />
            Markdown only <span className="mono pull-chart__legend-n">{totals.md}</span>
          </li>
          <li className={`pull-chart__legend-item${filter === 'md' ? ' is-muted' : ''}`}>
            <span className="pull-chart__swatch pull-chart__swatch--dynamic" aria-hidden="true" />
            Isolated <span className="mono pull-chart__legend-n">{totals.dyn}</span>
          </li>
        </ul>
      </div>

      <div className="pull-chart__plot" ref={plotRef} onPointerLeave={onPointerLeave}>
        <svg width={width} height={height} role="group" aria-label="Pulls per day over the last 14 days, split by mode">
          {ticks(max).map((t) => {
            const y = yOf(t);
            return (
              <g key={t}>
                <line
                  className={t === 0 ? 'pull-chart__baseline' : 'pull-chart__grid'}
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y}
                  y2={y}
                />
                <text className="pull-chart__tick" x={MARGIN.left - 8} y={y + 4} textAnchor="end">
                  {t}
                </text>
              </g>
            );
          })}

          {data.map((d, i) => {
            const base = showMd ? d.md_only : 0;
            const dyn = showDyn ? d.dynamic_write : 0;
            const x = centerOf(i) - barW / 2;
            const dimmed = active !== null && active !== i;
            return (
              <motion.g
                key={d.date}
                initial={false}
                animate={{ opacity: dimmed ? DIM_OPACITY : 1 }}
                transition={{ duration: reduce ? 0 : 0.16 }}
              >
                <motion.rect
                  className="pull-chart__bar pull-chart__bar--md"
                  x={x}
                  width={barW}
                  rx={dyn > 0 ? 0 : RADIUS}
                  initial={{ y: baseline, height: 0 }}
                  animate={{ y: yOf(base), height: hOf(base) }}
                  transition={transitionFor(i)}
                />
                <motion.rect
                  className="pull-chart__bar pull-chart__bar--dynamic"
                  x={x}
                  width={barW}
                  rx={RADIUS}
                  initial={{ y: baseline, height: 0 }}
                  animate={{ y: yOf(base + dyn), height: hOf(dyn) }}
                  transition={transitionFor(i)}
                />
              </motion.g>
            );
          })}

          {data.map((d, i) => {
            const isToday = i === data.length - 1;
            const showLabel = !compact || (data.length - 1 - i) % 2 === 0;
            if (!showLabel) return null;
            return (
              <text
                key={`x-${d.date}`}
                className={`pull-chart__tick mono${isToday ? ' pull-chart__tick--today' : ''}`}
                x={centerOf(i)}
                y={height - 8}
                textAnchor="middle"
              >
                {isToday ? 'Today' : d.date.slice(5)}
              </text>
            );
          })}

          {/* Full-height hit areas: hover, tap and keyboard focus per day. */}
          {data.map((d, i) => (
            <rect
              key={`hit-${d.date}`}
              className="pull-chart__hit"
              x={MARGIN.left + i * band}
              y={MARGIN.top}
              width={band}
              height={innerH}
              tabIndex={0}
              role="img"
              aria-label={`${formatShortDate(d.date)}: ${d.md_only} markdown only, ${d.dynamic_write} isolated pulls`}
              onPointerEnter={onPointerEnter(i)}
              onPointerDown={onPointerDown(i)}
              onKeyDown={onKeyDown(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            />
          ))}

          {allZero && (
            <text
              className="pull-chart__empty"
              x={MARGIN.left + innerW / 2}
              y={MARGIN.top + innerH / 2 + 4}
              textAnchor="middle"
            >
              No pulls in the last 14 days.
            </text>
          )}
        </svg>

        <AnimatePresence>
          {tipData && (
            <motion.div
              key="tip"
              className="pull-chart__tip"
              style={{ width: TIP_W }}
              initial={{ opacity: 0, x: tipX, y: tipY }}
              animate={{ opacity: 1, x: tipX, y: tipY }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0 } : TIP_SPRING}
              aria-hidden="true"
            >
              <p className="pull-chart__tip-date mono">{formatShortDate(tipData.date)}</p>
              <p className="pull-chart__tip-row">
                <span className="pull-chart__swatch pull-chart__swatch--md" />
                Markdown only
                <span className="pull-chart__tip-n mono">{tipData.md_only}</span>
              </p>
              <p className="pull-chart__tip-row">
                <span className="pull-chart__swatch pull-chart__swatch--dynamic" />
                Isolated
                <span className="pull-chart__tip-n mono">{tipData.dynamic_write}</span>
              </p>
              <p className="pull-chart__tip-total">
                Total
                <span className="pull-chart__tip-n mono">{tipData.md_only + tipData.dynamic_write}</span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
