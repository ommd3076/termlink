import { describe, expect, it } from 'vitest';
import { dropToMarkdown, markdownEntry } from './markdown';

const file = (path: string, content: string, language: string | null = 'javascript') => ({
  path,
  size: content.length,
  language,
  content,
});

describe('dropToMarkdown', () => {
  it('writes the title and one fenced section per file in order', () => {
    const md = dropToMarkdown('Notes', [file('a.js', 'const a = 1;\n'), file('lib/b.md', 'hi', null)]);
    expect(md).toBe(
      ['# Notes', '## a.js\n\n```javascript\nconst a = 1;\n```', '## lib/b.md\n\n```\nhi\n```'].join('\n\n') + '\n',
    );
  });

  it('uses a longer fence when the content contains backticks', () => {
    const md = dropToMarkdown('T', [file('x.md', 'before\n```\ninside\n```\nafter', 'markdown')]);
    expect(md).toContain('````markdown\nbefore\n```\ninside\n```\nafter\n````');
  });
});

describe('markdownEntry', () => {
  it('names the text <code>.md, marks it markdown and counts UTF-8 bytes', () => {
    const entry = markdownEntry('428', '# Café\n');
    expect(entry).toEqual({ path: '428.md', size: 8, language: 'markdown', content: '# Café\n' });
  });
});
