import { describe, expect, it } from 'vitest';
import { buildFileTree, flattenFiles, type TreeNode } from './fileTree';

interface F {
  path: string;
  size: number;
}

const names = (nodes: TreeNode<F>[]): string[] =>
  nodes.map((n) => (n.kind === 'folder' ? `${n.name}/` : n.name));

describe('buildFileTree', () => {
  it('nests slash-separated paths into folders', () => {
    const tree = buildFileTree<F>([
      { path: 'models/User.js', size: 10 },
      { path: 'app.js', size: 5 },
    ]);
    expect(names(tree)).toEqual(['models/', 'app.js']);
    const models = tree[0]!;
    expect(models.kind === 'folder' && names(models.children)).toEqual(['User.js']);
  });

  it('lists folders before files and sorts numerically by name', () => {
    const tree = buildFileTree<F>([
      { path: 'file10.txt', size: 1 },
      { path: 'file2.txt', size: 1 },
      { path: 'zeta/a.js', size: 1 },
      { path: 'alpha/b.js', size: 1 },
    ]);
    expect(names(tree)).toEqual(['alpha/', 'zeta/', 'file2.txt', 'file10.txt']);
  });

  it('keeps deep folders and gives full paths to every node', () => {
    const tree = buildFileTree<F>([{ path: 'a/b/c/d.md', size: 3 }]);
    const a = tree[0]!;
    expect(a.kind).toBe('folder');
    if (a.kind !== 'folder') return;
    expect(a.path).toBe('a');
    const b = a.children[0]!;
    expect(b.kind === 'folder' && b.path).toBe('a/b');
    const c = b.kind === 'folder' ? b.children[0]! : null;
    expect(c && c.kind === 'folder' && c.path).toBe('a/b/c');
    const d = c && c.kind === 'folder' ? c.children[0]! : null;
    expect(d && d.kind === 'file' && d.path).toBe('a/b/c/d.md');
  });

  it('ignores empty segments and keeps the file object', () => {
    const file = { path: '/x//y.txt', size: 7 };
    const tree = buildFileTree<F>([file]);
    const flat = flattenFiles(tree);
    expect(flat).toEqual([file]);
    expect(names(tree)).toEqual(['x/']);
  });
});

describe('flattenFiles', () => {
  it('returns files depth first in display order', () => {
    const tree = buildFileTree<F>([
      { path: 'b.js', size: 1 },
      { path: 'lib/z.js', size: 1 },
      { path: 'lib/a.js', size: 1 },
    ]);
    expect(flattenFiles(tree).map((f) => f.path)).toEqual(['lib/a.js', 'lib/z.js', 'b.js']);
  });
});

describe('buildFileTree pinnedPath', () => {
  it('moves a root-level pinned file ahead of folders and other files', () => {
    const files = [
      { path: 'a.js', size: 1 },
      { path: 'lib/b.js', size: 1 },
      { path: '428.md', size: 1 },
    ];
    const tree = buildFileTree(files, '428.md');
    expect(tree.map((n) => n.name)).toEqual(['428.md', 'lib', 'a.js']);
  });

  it('leaves the order alone without a pinned path', () => {
    const files = [
      { path: 'a.js', size: 1 },
      { path: '428.md', size: 1 },
    ];
    expect(buildFileTree(files).map((n) => n.name)).toEqual(['428.md', 'a.js']);
  });
});
