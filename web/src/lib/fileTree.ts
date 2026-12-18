/** A file in a drop, addressed by its slash-separated path. */
export interface PathFile {
  path: string;
  size: number;
}

export interface TreeFile<T extends PathFile> {
  kind: 'file';
  name: string;
  path: string;
  file: T;
}

export interface TreeFolder<T extends PathFile> {
  kind: 'folder';
  name: string;
  path: string;
  children: TreeNode<T>[];
}

export type TreeNode<T extends PathFile> = TreeFile<T> | TreeFolder<T>;

/**
 * Builds the folder tree for a drop. Folders sort before files; both sort
 * by name with numeric awareness. Paths are split on "/". Folders that only
 * contain other folders are kept as-is. A pinned root-level file path is moved
 * to the top of the list.
 */
export function buildFileTree<T extends PathFile>(files: T[], pinnedPath?: string): TreeNode<T>[] {
  const root: TreeFolder<T> = { kind: 'folder', name: '', path: '', children: [] };
  const folders = new Map<string, TreeFolder<T>>([['', root]]);

  for (const file of files) {
    const parts = file.path.split('/').filter((p) => p.length > 0);
    if (parts.length === 0) continue;
    let parent = root;
    let prefix = '';
    for (const segment of parts.slice(0, -1)) {
      prefix = prefix ? `${prefix}/${segment}` : segment;
      let folder = folders.get(prefix);
      if (!folder) {
        folder = { kind: 'folder', name: segment, path: prefix, children: [] };
        folders.set(prefix, folder);
        parent.children.push(folder);
      }
      parent = folder;
    }
    const name = parts[parts.length - 1]!;
    parent.children.push({ kind: 'file', name, path: file.path, file });
  }

  sortNodes(root.children);
  if (pinnedPath !== undefined) {
    // A pinned root-level file leads the list, ahead of folders.
    const at = root.children.findIndex((n) => n.kind === 'file' && n.path === pinnedPath);
    if (at > 0) {
      const [node] = root.children.splice(at, 1);
      root.children.unshift(node!);
    }
  }
  return root.children;
}

function sortNodes<T extends PathFile>(nodes: TreeNode<T>[]): void {
  nodes.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true });
  });
  for (const node of nodes) {
    if (node.kind === 'folder') sortNodes(node.children);
  }
}

/** Every file in a tree, depth first, in display order. */
export function flattenFiles<T extends PathFile>(nodes: TreeNode<T>[]): T[] {
  const out: T[] = [];
  for (const node of nodes) {
    if (node.kind === 'file') out.push(node.file);
    else out.push(...flattenFiles(node.children));
  }
  return out;
}
