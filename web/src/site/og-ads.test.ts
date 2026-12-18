/// <reference types="node" />
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { vi, describe, expect, it, beforeAll } from 'vitest';
import { buildSite } from '../../../scripts/build-site';
import { interFontFiles, woffToSfnt, wrapLines } from '../../../scripts/og';
import { ALL_GUIDES } from '../../site/guides/data';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const ROOT = resolve(__dirname, '../../..');
const PUB = 'ca-pub-1234567890123456';

function pngSize(buf: Buffer): { w: number; h: number } {
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

describe('og: fonts and text', () => {
  it('converts Inter WOFF to a TrueType or OpenType sfnt', () => {
    const woff = readFileSync(join(ROOT, 'node_modules/@fontsource/inter/files/inter-latin-600-normal.woff'));
    const sfnt = woffToSfnt(woff);
    const flavor = sfnt.readUInt32BE(0);
    expect([0x00010000, 0x4f54544f]).toContain(flavor);
    expect(sfnt.length).toBeGreaterThan(10_000);
  });

  it('writes the converted fonts for resvg', () => {
    for (const f of interFontFiles()) expect(existsSync(f)).toBe(true);
  });

  it('wraps long titles into at most three lines', () => {
    const lines = wrapLines('How to share files with an AI coding agent from the terminal in one step', 20, 3);
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.every((l) => l.length <= 21)).toBe(true);
  });
});

describe('og and ads output', () => {
  let outDir: string;

  beforeAll(() => {
    outDir = mkdtempSync(join(tmpdir(), 'termlink-og-'));
    buildSite({ outDir, origin: 'https://example.test', date: '2026-12-18', root: ROOT, adsenseClient: PUB });
  }, 60_000);

  it('writes a 1200x630 default card', () => {
    const { w, h } = pngSize(readFileSync(join(outDir, 'og/default.png')));
    expect([w, h]).toEqual([1200, 630]);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('writes a 1200x630 card for guide %s', (slug) => {
    const { w, h } = pngSize(readFileSync(join(outDir, `og/${slug}.png`)));
    expect([w, h]).toEqual([1200, 630]);
  });

  it('writes ads.txt with the publisher id without the ca- prefix', () => {
    const txt = readFileSync(join(outDir, 'ads.txt'), 'utf8');
    expect(txt.trim()).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
  });

  it('renders the labelled ad block and the AdSense loader on the landing page', () => {
    const html = readFileSync(join(outDir, 'index.html'), 'utf8');
    expect(html).toContain('Advertisement');
    expect(html).toContain('adsbygoogle');
    expect(html).toContain(`data-ad-client="${PUB}"`);
  });

  it('keeps ads off guides and the upload tool markup', () => {
    const guide = readFileSync(join(outDir, 'guides/share-files-to-powershell/index.html'), 'utf8');
    expect(guide).not.toContain('adsbygoogle');
    const landing = readFileSync(join(outDir, 'index.html'), 'utf8');
    const toolStart = landing.indexOf('id="upload-tool"');
    const adStart = landing.indexOf('Advertisement');
    expect(adStart).toBeGreaterThan(toolStart);
  });
});
