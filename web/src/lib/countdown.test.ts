import { describe, expect, it } from 'vitest';
import { describeAdminExpiry, describeExpiry } from './countdown';

const NOW = 1_800_000_000;

describe('describeExpiry', () => {
  it('reads a kept drop as kept by its owner', () => {
    expect(describeExpiry(null, NOW)).toBe('Kept by owner');
  });

  it('counts down in days, hours and minutes', () => {
    expect(describeExpiry(NOW + 7 * 86400, NOW)).toBe('Deletes in 7 days');
    expect(describeExpiry(NOW + 23 * 3600 + 500, NOW)).toBe('Deletes in 23 h');
    expect(describeExpiry(NOW + 20 * 60, NOW)).toBe('Deletes in 20 min');
  });

  it('never shows zero minutes for a drop that is about to go', () => {
    expect(describeExpiry(NOW + 5, NOW)).toBe('Deletes in 1 min');
  });

  it('reports expired drops', () => {
    expect(describeExpiry(NOW, NOW)).toBe('Expired');
    expect(describeExpiry(NOW - 10, NOW)).toBe('Expired');
  });

  it('uses two days as the switch to whole days', () => {
    expect(describeExpiry(NOW + 2 * 86400, NOW)).toBe('Deletes in 2 days');
    expect(describeExpiry(NOW + 2 * 86400 - 1, NOW)).toBe('Deletes in 47 h');
  });
});

describe('describeAdminExpiry', () => {
  it('shows kept drops as kept forever', () => {
    expect(describeAdminExpiry(NOW + 86400, true, NOW)).toBe('Kept forever');
    expect(describeAdminExpiry(null, false, NOW)).toBe('Kept forever');
  });

  it('shows the time left for drops that expire', () => {
    expect(describeAdminExpiry(NOW + 18 * 3600, false, NOW)).toBe('Expires in 18 h');
  });

  it('is empty when the server sent no expiry', () => {
    expect(describeAdminExpiry(undefined, undefined, NOW)).toBe('');
  });
});
