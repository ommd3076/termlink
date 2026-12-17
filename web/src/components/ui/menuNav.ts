/** Pure helpers for the overflow menu: keyboard targets and viewport placement. No DOM access. */

export type MenuNavKey = 'ArrowDown' | 'ArrowUp' | 'Home' | 'End';

export const MENU_NAV_KEYS: readonly string[] = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

export function isMenuNavKey(key: string): key is MenuNavKey {
  return MENU_NAV_KEYS.includes(key);
}

/** Index of the first enabled item, or -1 when none is enabled. */
export function firstEnabled(enabled: readonly boolean[]): number {
  return enabled.indexOf(true);
}

/** Index of the last enabled item, or -1 when none is enabled. */
export function lastEnabled(enabled: readonly boolean[]): number {
  for (let i = enabled.length - 1; i >= 0; i--) {
    if (enabled[i]) return i;
  }
  return -1;
}

/**
 * Next focus target for a navigation key. Arrow keys wrap and skip disabled
 * items. Home and End jump to the first and last enabled item. With nothing
 * focused yet, ArrowDown lands on the first enabled item and ArrowUp on the
 * last. Returns -1 when no item is enabled.
 */
export function nextIndex(current: number, key: MenuNavKey, enabled: readonly boolean[]): number {
  const count = enabled.length;
  if (count === 0 || !enabled.some(Boolean)) return -1;

  switch (key) {
    case 'Home':
      return firstEnabled(enabled);
    case 'End':
      return lastEnabled(enabled);
    case 'ArrowDown': {
      if (current < 0 || current >= count) return firstEnabled(enabled);
      for (let step = 1; step <= count; step++) {
        const i = (current + step) % count;
        if (enabled[i]) return i;
      }
      return -1;
    }
    case 'ArrowUp': {
      if (current < 0 || current >= count) return lastEnabled(enabled);
      for (let step = 1; step <= count; step++) {
        const i = (current - step + count * step) % count;
        if (enabled[i]) return i;
      }
      return -1;
    }
  }
}

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export interface Position {
  top: number;
  left: number;
}

export const MENU_GAP = 4;
export const MENU_EDGE = 8;

/**
 * Fixed-position placement for a menu anchored to a trigger. The menu opens
 * below the trigger and aligns to its right edge. It flips above when there
 * is not enough room below, and it is clamped inside the viewport on both
 * axes, so it stays on screen at 360px wide.
 */
export function placeMenu(trigger: Box, menu: { width: number; height: number }, viewport: Viewport): Position {
  const triggerBottom = trigger.top + trigger.height;
  const triggerRight = trigger.left + trigger.width;

  const belowTop = triggerBottom + MENU_GAP;
  const aboveTop = trigger.top - MENU_GAP - menu.height;
  const fitsBelow = belowTop + menu.height <= viewport.height - MENU_EDGE;
  const fitsAbove = aboveTop >= MENU_EDGE;
  const rawTop = fitsBelow || !fitsAbove ? belowTop : aboveTop;

  const rawLeft = triggerRight - menu.width;

  const maxTop = Math.max(MENU_EDGE, viewport.height - menu.height - MENU_EDGE);
  const maxLeft = Math.max(MENU_EDGE, viewport.width - menu.width - MENU_EDGE);

  return {
    top: Math.min(Math.max(rawTop, MENU_EDGE), maxTop),
    left: Math.min(Math.max(rawLeft, MENU_EDGE), maxLeft),
  };
}
