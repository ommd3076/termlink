import type { PublicDropFile } from './publicTypes';

/** The drop's Markdown text as a file entry named <code>.md, for the file list. */
export function markdownEntry(code: string, markdown: string): PublicDropFile {
  return {
    path: `${code}.md`,
    size: new TextEncoder().encode(markdown).byteLength,
    language: 'markdown',
    content: markdown,
  };
}

/** A code fence longer than any backtick run inside the content, so the content cannot close it. */
function fenceFor(content: string): string {
  let longest = 0;
  for (const run of content.match(/`+/g) ?? []) longest = Math.max(longest, run.length);
  return '`'.repeat(Math.max(3, longest + 1));
}

/** One Markdown document with every file as a fenced section, in the given order. */
export function dropToMarkdown(title: string, files: PublicDropFile[]): string {
  const sections = files.map((f) => {
    const fence = fenceFor(f.content);
    const lang = f.language ?? '';
    return `## ${f.path}\n\n${fence}${lang}\n${f.content.replace(/\n$/, '')}\n${fence}`;
  });
  return [`# ${title}`, ...sections].join('\n\n') + '\n';
}
