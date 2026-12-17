import { b64ToUtf8 } from './base64';
import { languageFor } from './languages';

export interface BundleFile {
  filename: string;
  content_b64: string;
  size_bytes: number;
  is_binary: 0 | 1;
}

export function bundleFilename(slug: string): string {
  return `${slug}.md`;
}

export function fenceFor(content: string): string {
  let longest = 0;
  const runs = content.match(/`+/g);
  if (runs) {
    for (const run of runs) {
      if (run.length > longest) longest = run.length;
    }
  }
  return '`'.repeat(Math.max(3, longest + 1));
}

function renderFile(file: BundleFile): string {
  const heading = `## ${file.filename}`;
  if (file.is_binary === 1) {
    return `${heading}\n\n_Binary file · ${file.size_bytes} bytes · not inlined._`;
  }
  const text = b64ToUtf8(file.content_b64);
  const fence = fenceFor(text);
  const body = text === '' ? '' : text.endsWith('\n') ? text : `${text}\n`;
  return `${heading}\n\n${fence}${languageFor(file.filename)}\n${body}${fence}`;
}

/**
 * Bundle order: root files first, then folder files grouped by folder, folders
 * alphabetically (case-insensitive), files alphabetically within a folder.
 */
export function bundleOrder(files: BundleFile[]): BundleFile[] {
  const key = (name: string): [number, string] => {
    const slash = name.lastIndexOf('/');
    return [slash < 0 ? 0 : 1, name.toLowerCase()];
  };
  return [...files].sort((a, b) => {
    const [rootA, lowerA] = key(a.filename);
    const [rootB, lowerB] = key(b.filename);
    if (rootA !== rootB) return rootA - rootB;
    if (lowerA !== lowerB) return lowerA < lowerB ? -1 : 1;
    return a.filename < b.filename ? -1 : a.filename > b.filename ? 1 : 0;
  });
}

export function buildBundle(input: { slug: string; title: string; files: BundleFile[] }): string {
  const count = input.files.length;
  const meta = `Termlink drop \`${input.slug}\` · ${count} ${count === 1 ? 'file' : 'files'}`;
  const sections = [`# ${input.title}`, meta, ...bundleOrder(input.files).map(renderFile)];
  return `${sections.join('\n\n')}\n`;
}

export function resolveBundle(drop: {
  slug: string;
  title: string;
  custom_markdown: string | null;
  files: BundleFile[];
}): string {
  const custom = drop.custom_markdown;
  if (custom !== null && custom.trim().length > 0) {
    return custom.endsWith('\n') ? custom : `${custom}\n`;
  }
  return buildBundle({ slug: drop.slug, title: drop.title, files: drop.files });
}
