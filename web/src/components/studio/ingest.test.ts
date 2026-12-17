import { describe, expect, it } from 'vitest';
import { INGEST_LIMITS, ingestDrop, isMarkdownName, type IncomingFile, type IngestState } from './ingest';
import type { DraftFile } from './useStudioDraft';

const enc = (s: string) => new TextEncoder().encode(s);

function ids() {
  let n = 0;
  return () => `id-${++n}`;
}

function emptyState(): IngestState {
  return { files: [], customMarkdown: null, markdownName: null };
}

function file(name: string, text: string): IncomingFile {
  return { name, bytes: enc(text) };
}

function draftFile(filename: string, size: number): DraftFile {
  return {
    id: `existing-${filename}`,
    filename,
    content_b64: '',
    size_bytes: size,
    is_binary: false,
    included: true,
  };
}

describe('isMarkdownName', () => {
  it('matches .md regardless of case', () => {
    expect(isMarkdownName('notes.md')).toBe(true);
    expect(isMarkdownName('NOTES.MD')).toBe(true);
    expect(isMarkdownName('notes.md.txt')).toBe(false);
  });
});

describe('ingestDrop markdown mode', () => {
  it('turns a lone .md into the markdown body when the draft has no files', () => {
    const out = ingestDrop(emptyState(), [file('readme.md', '# Hi\n')], ids());
    expect(out.next.customMarkdown).toBe('# Hi\n');
    expect(out.next.markdownName).toBe('readme.md');
    expect(out.next.files).toEqual([]);
    expect(out.rejected).toEqual([]);
    expect(out.notices[0]).toMatch(/Markdown mode on/);
  });

  it('keeps a lone .md as a regular file when the draft already has files', () => {
    const state: IngestState = { files: [draftFile('app.js', 3)], customMarkdown: null, markdownName: null };
    const out = ingestDrop(state, [file('readme.md', '# Hi\n')], ids());
    expect(out.next.customMarkdown).toBeNull();
    expect(out.next.files.map((f) => f.filename)).toEqual(['app.js', 'readme.md']);
  });

  it('does not treat two dropped files as markdown mode', () => {
    const out = ingestDrop(emptyState(), [file('a.md', 'a'), file('b.txt', 'b')], ids());
    expect(out.next.customMarkdown).toBeNull();
    expect(out.next.files.map((f) => f.filename)).toEqual(['a.md', 'b.txt']);
  });

  it('rejects a binary .md as markdown', () => {
    const bin: IncomingFile = { name: 'blob.md', bytes: new Uint8Array([0x23, 0, 0x20]) };
    const out = ingestDrop(emptyState(), [bin], ids());
    expect(out.next.customMarkdown).toBeNull();
    expect(out.rejected[0]?.reason).toMatch(/UTF-8/);
  });

  it('rejects regular files while markdown mode is on', () => {
    const state: IngestState = { files: [], customMarkdown: '# x', markdownName: 'x.md' };
    const out = ingestDrop(state, [file('app.js', 'x=1')], ids());
    expect(out.next).toBe(state);
    expect(out.rejected).toHaveLength(1);
  });

  it('replaces the markdown body when a new lone .md arrives', () => {
    const state: IngestState = { files: [], customMarkdown: '# old', markdownName: 'old.md' };
    const out = ingestDrop(state, [file('new.md', '# new')], ids());
    expect(out.next.customMarkdown).toBe('# new');
    expect(out.notices[0]).toBe('Replaced markdown with new.md');
  });
});

describe('ingestDrop files', () => {
  it('adds files and encodes content, size and binary flag', () => {
    const bin: IncomingFile = { name: 'logo.png', bytes: new Uint8Array([0, 1, 2, 255]) };
    const out = ingestDrop(emptyState(), [file('app.js', 'let a=1;'), bin], ids());
    expect(out.next.files).toHaveLength(2);
    const [js, png] = out.next.files;
    expect(js?.size_bytes).toBe(8);
    expect(js?.is_binary).toBe(false);
    expect(js?.included).toBe(true);
    expect(png?.is_binary).toBe(true);
    expect(out.notices[0]).toBe('Added 2 files');
  });

  it('replaces an existing file case-insensitively and keeps its position', () => {
    const state: IngestState = {
      files: [draftFile('a.js', 1), draftFile('App.js', 2)],
      customMarkdown: null,
      markdownName: null,
    };
    const out = ingestDrop(state, [file('APP.JS', 'new')], ids());
    expect(out.next.files.map((f) => f.filename)).toEqual(['a.js', 'APP.JS']);
    expect(out.next.files[1]?.size_bytes).toBe(3);
    expect(out.next.files[1]?.id).toBe('existing-App.js');
    expect(out.notices).toEqual(['Replaced APP.JS']);
  });

  it('rejects invalid filenames with the sanitizer reason and keeps the rest', () => {
    const out = ingestDrop(emptyState(), [file('bad name?.txt', 'x'), file('ok.txt', 'y')], ids());
    expect(out.next.files.map((f) => f.filename)).toEqual(['ok.txt']);
    expect(out.rejected).toHaveLength(1);
    expect(out.rejected[0]?.reason).toMatch(/invalid filename/);
  });

  it('rejects a file over the per-file limit', () => {
    const big: IncomingFile = { name: 'big.bin', bytes: new Uint8Array(INGEST_LIMITS.maxFileBytes + 1) };
    const out = ingestDrop(emptyState(), [big], ids());
    expect(out.next.files).toEqual([]);
    expect(out.rejected[0]?.reason).toMatch(/per-file limit/);
  });

  it('rejects a file that would exceed the total limit', () => {
    const state: IngestState = {
      files: [draftFile('seed.bin', INGEST_LIMITS.maxTotalBytes - 10)],
      customMarkdown: null,
      markdownName: null,
    };
    const out = ingestDrop(state, [{ name: 'more.bin', bytes: new Uint8Array(11) }], ids());
    expect(out.next.files).toHaveLength(1);
    expect(out.rejected[0]?.reason).toMatch(/8 MiB/);
  });

  it('allows a replacement that fits even when the total is near the limit', () => {
    const state: IngestState = {
      files: [draftFile('seed.bin', INGEST_LIMITS.maxTotalBytes - 10)],
      customMarkdown: null,
      markdownName: null,
    };
    const out = ingestDrop(state, [{ name: 'seed.bin', bytes: new Uint8Array(5) }], ids());
    expect(out.rejected).toEqual([]);
    expect(out.next.files[0]?.size_bytes).toBe(5);
  });

  it('rejects new files beyond the 50-file count limit', () => {
    const existing = Array.from({ length: INGEST_LIMITS.maxFiles }, (_, i) => draftFile(`f${i}.txt`, 1));
    const state: IngestState = { files: existing, customMarkdown: null, markdownName: null };
    const out = ingestDrop(state, [file('extra.txt', 'x'), file('f0.txt', 'replaced')], ids());
    expect(out.next.files).toHaveLength(INGEST_LIMITS.maxFiles);
    expect(out.rejected.map((r) => r.name)).toEqual(['extra.txt']);
  });
});
