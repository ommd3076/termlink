import { describe, expect, it } from 'vitest';
import { firstEnabled, isMenuNavKey, lastEnabled, nextIndex, placeMenu } from './menuNav';

describe('isMenuNavKey', () => {
  it('accepts only the four navigation keys', () => {
    expect(isMenuNavKey('ArrowDown')).toBe(true);
    expect(isMenuNavKey('ArrowUp')).toBe(true);
    expect(isMenuNavKey('Home')).toBe(true);
    expect(isMenuNavKey('End')).toBe(true);
    expect(isMenuNavKey('Enter')).toBe(false);
    expect(isMenuNavKey('Escape')).toBe(false);
  });
});

describe('firstEnabled and lastEnabled', () => {
  it('find the outer enabled items', () => {
    expect(firstEnabled([false, true, true, false])).toBe(1);
    expect(lastEnabled([false, true, true, false])).toBe(2);
  });

  it('return -1 when nothing is enabled or the list is empty', () => {
    expect(firstEnabled([false, false])).toBe(-1);
    expect(lastEnabled([false, false])).toBe(-1);
    expect(firstEnabled([])).toBe(-1);
    expect(lastEnabled([])).toBe(-1);
  });
});

describe('nextIndex', () => {
  const all = [true, true, true];

  it('moves down and wraps from the last item to the first', () => {
    expect(nextIndex(0, 'ArrowDown', all)).toBe(1);
    expect(nextIndex(1, 'ArrowDown', all)).toBe(2);
    expect(nextIndex(2, 'ArrowDown', all)).toBe(0);
  });

  it('moves up and wraps from the first item to the last', () => {
    expect(nextIndex(2, 'ArrowUp', all)).toBe(1);
    expect(nextIndex(1, 'ArrowUp', all)).toBe(0);
    expect(nextIndex(0, 'ArrowUp', all)).toBe(2);
  });

  it('skips disabled items in both directions', () => {
    const gap = [true, false, true, false, true];
    expect(nextIndex(0, 'ArrowDown', gap)).toBe(2);
    expect(nextIndex(2, 'ArrowDown', gap)).toBe(4);
    expect(nextIndex(4, 'ArrowDown', gap)).toBe(0);
    expect(nextIndex(4, 'ArrowUp', gap)).toBe(2);
    expect(nextIndex(0, 'ArrowUp', gap)).toBe(4);
  });

  it('jumps to the first and last enabled item with Home and End', () => {
    const gap = [false, true, false, true, false];
    expect(nextIndex(3, 'Home', gap)).toBe(1);
    expect(nextIndex(1, 'End', gap)).toBe(3);
    expect(nextIndex(-1, 'Home', all)).toBe(0);
    expect(nextIndex(-1, 'End', all)).toBe(2);
  });

  it('starts from the first item on ArrowDown and the last on ArrowUp when nothing is focused', () => {
    expect(nextIndex(-1, 'ArrowDown', [false, true, true])).toBe(1);
    expect(nextIndex(-1, 'ArrowUp', [true, true, false])).toBe(1);
  });

  it('handles a single enabled item and an empty menu', () => {
    expect(nextIndex(0, 'ArrowDown', [true])).toBe(0);
    expect(nextIndex(0, 'ArrowUp', [true])).toBe(0);
    expect(nextIndex(-1, 'ArrowDown', [])).toBe(-1);
    expect(nextIndex(-1, 'End', [false, false])).toBe(-1);
  });
});

describe('placeMenu', () => {
  const menu = { width: 200, height: 160 };

  it('opens below the trigger and aligns to its right edge', () => {
    const pos = placeMenu({ top: 100, left: 600, width: 32, height: 32 }, menu, { width: 1024, height: 768 });
    expect(pos).toEqual({ top: 136, left: 432 });
  });

  it('flips above the trigger when there is no room below', () => {
    const pos = placeMenu({ top: 600, left: 600, width: 32, height: 32 }, menu, { width: 1024, height: 768 });
    expect(pos.top).toBe(600 - 4 - 160);
  });

  it('keeps the menu inside a 360px viewport', () => {
    const pos = placeMenu({ top: 20, left: 4, width: 32, height: 32 }, menu, { width: 360, height: 640 });
    expect(pos.left).toBeGreaterThanOrEqual(8);
    expect(pos.left + menu.width).toBeLessThanOrEqual(360 - 8);
    expect(pos.top).toBeGreaterThanOrEqual(8);
  });

  it('clamps to the bottom edge when the menu is taller than the space above and below', () => {
    const tall = { width: 200, height: 500 };
    const pos = placeMenu({ top: 300, left: 100, width: 32, height: 32 }, tall, { width: 400, height: 600 });
    expect(pos.top).toBeGreaterThanOrEqual(8);
    expect(pos.top + tall.height).toBeLessThanOrEqual(600 - 8);
  });
});
