import { describe, it, expect } from 'vitest';
import { fileSummary, flatten, formatDate, menuTable, modeLabel } from '../src/presentation';

describe('fileSummary', () => {
  it('lists the names with the count', () => {
    expect(fileSummary(['app.js', 'passport.js', 'users.js'], 3)).toBe('3 (app.js, passport.js, users.js)');
  });

  it('shows at most eight names then the number left over', () => {
    const names = Array.from({ length: 10 }, (_, i) => `f${i}.js`);
    expect(fileSummary(names, 10)).toBe(`10 (${names.slice(0, 8).join(', ')}, +2 more)`);
  });

  it('calls a drop without files a markdown document', () => {
    expect(fileSummary([], 0)).toBe('markdown document');
  });
});

describe('modeLabel', () => {
  const base = { slug: '482', markdown_filename: '482.md' };

  it('states md-only without naming a -files folder', () => {
    const label = modeLabel({ ...base, files: undefined }, '\\');
    expect(label).toBe('.md only -> writes 482.md');
    expect(label).not.toContain('-files');
  });

  it('names the isolated folder with the target separator', () => {
    const files = [{ filename: 'a.js', content_b64: '', size_bytes: 0 }];
    expect(modeLabel({ ...base, files }, '\\')).toBe('isolated -> writes 482.md and 482-files\\ (1 file)');
    expect(modeLabel({ ...base, files: [...files, ...files] }, '/')).toBe('isolated -> writes 482.md and 482-files/ (2 files)');
  });
});

describe('formatDate', () => {
  it('formats a Unix timestamp as a UTC calendar date', () => {
    expect(formatDate(Date.UTC(2026, 11, 18, 23, 59) / 1000)).toBe('2026-12-18');
  });
});

describe('flatten', () => {
  it('collapses line breaks and tabs into single spaces', () => {
    expect(flatten('a\r\n\tb')).toBe('a b');
  });
});

describe('menuTable', () => {
  it('aligns every column to its widest cell and numbers the rows', () => {
    const rows = menuTable([
      { slug: '482', title: 'Short', file_count: 1, updated_at: 0 },
      { slug: '90210', title: 'Express auth starter', file_count: 12, updated_at: 1 },
    ]);
    // Title column starts after '  #  Code   ' (12 chars), is 20 wide, then two spaces.
    expect(rows[0]?.indexOf('Title')).toBe(12);
    expect(rows[0]?.indexOf('Files')).toBe(34);
    expect(rows[0]?.indexOf('Updated')).toBe(41);
    expect(rows[1]?.indexOf('Short')).toBe(12);
    expect(rows[2]?.indexOf('Express auth starter')).toBe(12);
    expect(rows[1]?.indexOf('1970-01-01')).toBe(41);
    expect(rows[2]?.indexOf('1970-01-01')).toBe(41);
    expect(rows[1]?.indexOf('1', 30)).toBe(34);
    expect(rows[2]?.indexOf('12', 30)).toBe(34);
  });
});
