// Human-facing text shared by the PowerShell and POSIX generators: the file
// summary and mode lines of the pull banner, and the menu table. Everything here
// is plain text. Callers quote it for their shell before it reaches a script.

import type { PullPayload } from './pull';

const NAME_LIMIT = 8;

/** Flattens line breaks and tabs so a value can sit on one banner or table line. */
export function flatten(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ');
}

/**
 * Banner summary of a drop's files: `3 (app.js, passport.js, users.js)`, at most
 * eight names then `, +N more`. A drop with no files is a markdown document.
 */
export function fileSummary(names: string[], count: number): string {
  if (count === 0) return 'markdown document';
  const shown = names.slice(0, NAME_LIMIT).join(', ');
  const more = count - Math.min(names.length, NAME_LIMIT);
  return `${count} (${more > 0 ? `${shown}, +${more} more` : shown})`;
}

/**
 * Banner line describing where the pull writes. Only the dynamic form names the
 * `-files` folder, so an md-only pull never mentions it. `sep` is the folder
 * separator of the target shell.
 */
export function modeLabel(payload: Pick<PullPayload, 'slug' | 'markdown_filename' | 'files'>, sep: '\\' | '/'): string {
  if (payload.files === undefined) return `.md only -> writes ${payload.markdown_filename}`;
  const n = payload.files.length;
  const noun = n === 1 ? 'file' : 'files';
  return `isolated -> writes ${payload.markdown_filename} and ${payload.slug}-files${sep} (${n} ${noun})`;
}

/** UTC calendar date of a Unix timestamp in seconds, as YYYY-MM-DD. */
export function formatDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

export interface TableDrop {
  slug: string;
  title: string;
  file_count: number;
  updated_at: number;
}

/**
 * Menu table: a header row and one row per drop, columns padded to the widest
 * cell. The `#` column is the number the user types.
 */
export function menuTable(drops: TableDrop[]): string[] {
  const header = ['#', 'Code', 'Title', 'Files', 'Updated'];
  const rows = drops.map((d, i) => [
    String(i + 1),
    d.slug,
    flatten(d.title),
    String(d.file_count),
    formatDate(d.updated_at),
  ]);
  const widths = header.map((h, c) => Math.max(h.length, ...rows.map((r) => (r[c] ?? '').length)));
  const line = (cells: string[]): string =>
    cells
      .map((cell, c) => cell.padEnd(widths[c] ?? 0))
      .join('  ')
      .trimEnd();
  return [line(header), ...rows.map(line)].map((l) => `  ${l}`);
}
