import { useMemo, useState, type ReactNode } from 'react';
import { buildFileTree, flattenFiles, type TreeNode } from '../../lib/fileTree';
import { formatBytes } from '../../lib/format';
import type { PublicDropFile } from '../../lib/publicTypes';
import './FileBrowser.css';

interface FileBrowserProps {
  files: PublicDropFile[];
  /** A root-level file path to list first and select by default. */
  pinnedPath?: string;
}

/** Folder tree on the left, the selected file on the right. Stacks on narrow screens. */
export function FileBrowser({ files, pinnedPath }: FileBrowserProps) {
  const tree = useMemo(() => buildFileTree(files, pinnedPath), [files, pinnedPath]);
  const ordered = useMemo(() => flattenFiles(tree), [tree]);
  const [selected, setSelected] = useState<string | null>(null);
  const active = ordered.find((f) => f.path === selected) ?? ordered[0] ?? null;

  if (!active) return null;

  return (
    <div className="fb">
      <nav className="fb__tree" aria-label="Files in this drop">
        <ul className="fb__list">
          {tree.map((node) => (
            <TreeItem
              key={node.path}
              node={node}
              depth={0}
              selectedPath={active.path}
              onSelect={setSelected}
            />
          ))}
        </ul>
      </nav>
      <FileViewer file={active} />
    </div>
  );
}

interface TreeItemProps {
  node: TreeNode<PublicDropFile>;
  depth: number;
  selectedPath: string;
  onSelect: (path: string) => void;
}

function TreeItem({ node, depth, selectedPath, onSelect }: TreeItemProps) {
  const [open, setOpen] = useState(true);
  const indent = { paddingLeft: `calc(var(--sp-3) + ${depth} * var(--sp-4))` };

  if (node.kind === 'folder') {
    return (
      <li>
        <button
          type="button"
          className="fb__folder"
          style={indent}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className={`fb__caret${open ? ' fb__caret--open' : ''}`} aria-hidden="true">
            ›
          </span>
          <span className="mono fb__name">{node.name}/</span>
        </button>
        {open && (
          <ul className="fb__list">
            {node.children.map((child) => (
              <TreeItem
                key={child.path}
                node={child}
                depth={depth + 1}
                selectedPath={selectedPath}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const current = node.path === selectedPath;
  return (
    <li>
      <button
        type="button"
        className={`fb__file${current ? ' fb__file--current' : ''}`}
        style={indent}
        aria-current={current ? 'true' : undefined}
        onClick={() => onSelect(node.path)}
      >
        <span className="mono fb__name">{node.name}</span>
        <span className="fb__size">{formatBytes(node.file.size)}</span>
      </button>
    </li>
  );
}

/** Plain monospace with line numbers. No highlighter: the drop is read, not styled. */
export function FileViewer({ file, action }: { file: PublicDropFile; action?: ReactNode }) {
  const lines = useMemo(() => file.content.replace(/\n$/, '').split('\n'), [file.content]);
  return (
    <section className="fb__viewer" aria-label={`Contents of ${file.path}`}>
      <header className="fb__viewer-head">
        <span className="mono fb__viewer-path">{file.path}</span>
        <span className="fb__viewer-meta">
          <span className="fb__size">
            {lines.length} {lines.length === 1 ? 'line' : 'lines'} · {formatBytes(file.size)}
          </span>
          {action}
        </span>
      </header>
      <pre className="fb__code mono">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="fb__line">
              <span className="fb__num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="fb__text">{line === '' ? ' ' : line}</span>
            </span>
          ))}
        </code>
      </pre>
    </section>
  );
}
