/// <reference types="node" />
// Open Graph images: one 1200x630 PNG for the default card and one per guide.
// Rendered from SVG with resvg. Inter comes from @fontsource/inter, which ships
// WOFF files only, so each WOFF is converted to a TTF that resvg can load.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const INTER_DIR = join(process.cwd(), 'node_modules', '@fontsource', 'inter', 'files');

/** Converts a WOFF (version 1) file to a plain SFNT (TTF/OTF) buffer. */
export function woffToSfnt(woff: Buffer): Buffer {
  if (woff.toString('ascii', 0, 4) !== 'wOFF') throw new Error('not a WOFF file');
  const flavor = woff.readUInt32BE(4);
  const numTables = woff.readUInt16BE(12);
  const tables: { tag: string; data: Buffer; checksum: number }[] = [];
  for (let i = 0; i < numTables; i++) {
    const at = 44 + i * 20;
    const tag = woff.toString('ascii', at, at + 4);
    const offset = woff.readUInt32BE(at + 4);
    const compLength = woff.readUInt32BE(at + 8);
    const origLength = woff.readUInt32BE(at + 12);
    const checksum = woff.readUInt32BE(at + 16);
    let data: Buffer = woff.subarray(offset, offset + compLength);
    if (compLength < origLength) data = inflateSync(data);
    tables.push({ tag, data, checksum });
  }
  tables.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));

  const n = tables.length;
  const entrySelector = Math.floor(Math.log2(n));
  const searchRange = 2 ** entrySelector * 16;
  const header = Buffer.alloc(12);
  header.writeUInt32BE(flavor, 0);
  header.writeUInt16BE(n, 4);
  header.writeUInt16BE(searchRange, 6);
  header.writeUInt16BE(entrySelector, 8);
  header.writeUInt16BE(n * 16 - searchRange, 10);

  const dir = Buffer.alloc(16 * n);
  const parts: Buffer[] = [header, dir];
  let offset = 12 + 16 * n;
  tables.forEach((t, i) => {
    dir.write(t.tag, i * 16, 'ascii');
    dir.writeUInt32BE(t.checksum, i * 16 + 4);
    dir.writeUInt32BE(offset, i * 16 + 8);
    dir.writeUInt32BE(t.data.length, i * 16 + 12);
    const padded = Buffer.alloc((t.data.length + 3) & ~3);
    t.data.copy(padded);
    parts.push(padded);
    offset += padded.length;
  });
  return Buffer.concat(parts);
}

let fontFilesCache: string[] | null = null;

/** Writes Inter 400 and 600 as TTF into a temp folder and returns their paths. */
export function interFontFiles(): string[] {
  if (fontFilesCache) return fontFilesCache;
  const dir = join(tmpdir(), 'termlink-og-fonts');
  mkdirSync(dir, { recursive: true });
  const out: string[] = [];
  for (const weight of [400, 600]) {
    const target = join(dir, `inter-latin-${weight}.ttf`);
    if (!existsSync(target)) {
      const woff = readFileSync(join(INTER_DIR, `inter-latin-${weight}-normal.woff`));
      writeFileSync(target, woffToSfnt(woff));
    }
    out.push(target);
  }
  fontFilesCache = out;
  return out;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Greedy word wrap by character count. Good enough for headline cards. */
export function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]?.replace(/[.,;: ]+$/, '')}…`;
    return kept;
  }
  return lines;
}

export interface OgCard {
  title: string;
  subtitle: string;
}

export function ogSvg({ title, subtitle }: OgCard): string {
  const lines = wrapLines(title, 26, 3);
  const headline = lines
    .map((l, i) => `<text x="80" y="${250 + i * 80}" font-family="Inter" font-weight="600" font-size="68" fill="#141413" letter-spacing="-1.5">${esc(l)}</text>`)
    .join('\n    ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FAF9F6"/>
  <text x="80" y="120" font-family="Inter" font-weight="600" font-size="36" fill="#141413" letter-spacing="-0.5">Termlink</text>
  <line x1="80" y1="150" x2="1120" y2="150" stroke="#E6E4DD" stroke-width="2"/>
    ${headline}
  <text x="80" y="560" font-family="Inter" font-weight="400" font-size="30" fill="#5C5A54">${esc(subtitle)}</text>
</svg>`;
}

export function renderPng(svg: string): Buffer {
  const resvg = new Resvg(svg, {
    font: { loadSystemFonts: false, fontFiles: interFontFiles(), defaultFontFamily: 'Inter' },
  });
  return Buffer.from(resvg.render().asPng());
}
