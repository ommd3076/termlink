/** Gridline count above the baseline. */
export const GRID_LINES = 4;
/** The y axis never tops out below this, so an almost-empty chart still has room. */
export const MIN_MAX = 4;

const STEPS = [1, 2, 5];
const MAX_EXPONENT = 15;

/**
 * Smallest whole-number gridline step from the 1, 2, 5 x 10^n series such that
 * GRID_LINES steps cover n. Keeps every tick an integer.
 */
export function niceStep(n: number): number {
  const target = Number.isFinite(n) ? Math.max(MIN_MAX, n) : MIN_MAX;
  for (let exp = 0; exp <= MAX_EXPONENT; exp++) {
    for (const m of STEPS) {
      const step = m * 10 ** exp;
      if (step * GRID_LINES >= target) return step;
    }
  }
  return 10 ** MAX_EXPONENT * GRID_LINES;
}

/** Nice y-axis maximum for data peaking at n: always a multiple of GRID_LINES. */
export function niceMax(n: number): number {
  return niceStep(n) * GRID_LINES;
}

/** Evenly spaced tick values from 0 up to max (inclusive), count + 1 values. */
export function ticks(max: number, count: number = GRID_LINES): number[] {
  return Array.from({ length: count + 1 }, (_, i) => (max * i) / count);
}

/**
 * Left or top edge for a tooltip of `size` anchored at `value`, kept inside
 * [0, bound] so it never spills out of the plot.
 */
export function clampToBounds(value: number, size: number, bound: number): number {
  return Math.min(Math.max(value, 0), Math.max(0, bound - size));
}
