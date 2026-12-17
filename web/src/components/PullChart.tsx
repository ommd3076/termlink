import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { niceMax, ticks } from '../lib/chartScale';
import type { TelemetryPoint } from '../lib/types';
import './PullChart.css';

const FALLBACK_WIDTH = 640;
const MOBILE_BREAKPOINT = 520;
const DAYS = 14;
const MARGIN = { top: 12, right: 8, bottom: 28, left: 40 };
const BAR_FILL = 0.6;
const RADIUS = 2;
const STAGGER = 0.035;
const SPRING = { type: 'spring' as const, stiffness: 170, damping: 22 };

export interface PullChartProps {
  /** null while loading: draws the frame without the empty message. */
  series: TelemetryPoint[] | null;
}

/** Stacked 14-day column chart: MD-only at the base, dynamic writes on top. */
export function PullChart({ series }: PullChartProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setMeasured(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      setMeasured(Math.floor(entries[0]?.contentRect.width ?? 0));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = measured > 0 ? measured : FALLBACK_WIDTH;
  const compact = width < MOBILE_BREAKPOINT;
  const height = compact ? 200 : 240;
  const data = series ?? [];
  const slots = data.length || DAYS;

  const peak = Math.max(0, ...data.map((d) => d.md_only + d.dynamic_write));
  const max = niceMax(peak);
  const innerW = Math.max(1, width - MARGIN.left - MARGIN.right);
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const baseline = MARGIN.top + innerH;
  const band = innerW / slots;
  const barW = band * BAR_FILL;

  const yOf = (v: number) => baseline - (v / max) * innerH;
  const hOf = (v: number) => (v / max) * innerH;
  const centerOf = (i: number) => MARGIN.left + i * band + band / 2;

  const transitionFor = (i: number) =>
    reduce ? { duration: 0 } : { ...SPRING, delay: i * STAGGER };

  return (
    <div className="pull-chart" ref={ref}>
      <svg
        width={width}
        height={height}
        role="group"
        aria-label="Pulls per day over the last 14 days, split by mode"
      >
        {ticks(max).map((t) => {
          const y = yOf(t);
          return (
            <g key={t}>
              {t === 0 ? (
                <line
                  className="pull-chart__baseline"
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y}
                  y2={y}
                />
              ) : (
                <line
                  className="pull-chart__grid"
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y}
                  y2={y}
                />
              )}
              <text className="pull-chart__tick" x={MARGIN.left - 8} y={y + 4} textAnchor="end">
                {t}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const x = centerOf(i) - barW / 2;
          const mdH = hOf(d.md_only);
          const dynH = hOf(d.dynamic_write);
          const dynamicOnTop = d.dynamic_write > 0;
          return (
            <g key={d.date}>
              {d.md_only > 0 && (
                <motion.rect
                  className="pull-chart__bar pull-chart__bar--md"
                  x={x}
                  width={barW}
                  rx={dynamicOnTop ? 0 : RADIUS}
                  initial={{ y: baseline, height: 0 }}
                  animate={{ y: baseline - mdH, height: mdH }}
                  transition={transitionFor(i)}
                />
              )}
              {dynamicOnTop && (
                <motion.rect
                  className="pull-chart__bar pull-chart__bar--dynamic"
                  x={x}
                  width={barW}
                  rx={RADIUS}
                  initial={{ y: baseline - mdH, height: 0 }}
                  animate={{ y: yOf(d.md_only + d.dynamic_write), height: dynH }}
                  transition={transitionFor(i)}
                />
              )}
            </g>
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

        {series && peak === 0 && (
          <text
            className="pull-chart__empty"
            x={MARGIN.left + innerW / 2}
            y={MARGIN.top + innerH / 2 + 4}
            textAnchor="middle"
          >
            No pulls in the last 14 days
          </text>
        )}
      </svg>
    </div>
  );
}
