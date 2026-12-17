import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { IncomingFile, Rejection } from './ingest';

export interface DropZoneProps {
  onFiles: (incoming: IncomingFile[], unreadable: Rejection[]) => void;
}

/** Reads browser files into bytes. Unreadable entries (e.g. folders) become rejections. */
async function readFiles(files: File[]): Promise<{ incoming: IncomingFile[]; unreadable: Rejection[] }> {
  const incoming: IncomingFile[] = [];
  const unreadable: Rejection[] = [];
  for (const f of files) {
    try {
      incoming.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
    } catch {
      unreadable.push({ name: f.name || 'unnamed', reason: 'could not be read (folders are not supported)' });
    }
  }
  return { incoming, unreadable };
}

/** Drag-and-drop target with click-to-browse. Directory structure is ignored. */
export function DropZone({ onFiles }: DropZoneProps) {
  const reduce = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [dragCount, setDragCount] = useState(0);

  const pick = async (list: FileList | File[]) => {
    const { incoming, unreadable } = await readFiles(Array.from(list));
    if (incoming.length > 0 || unreadable.length > 0) onFiles(incoming, unreadable);
  };

  const onDragOver = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!dragging) setDragging(true);
    const items = e.dataTransfer?.items?.length ?? 0;
    if (items !== dragCount) setDragCount(items);
  };

  const onDragLeave = (e: DragEvent<HTMLButtonElement>) => {
    const next = e.relatedTarget;
    if (next instanceof Node && e.currentTarget.contains(next)) return;
    setDragging(false);
  };

  const onDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragging(false);
    void pick(e.dataTransfer.files);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (list && list.length > 0) void pick(list);
    e.target.value = '';
  };

  const title = dragging
    ? dragCount > 0
      ? `Release to add ${dragCount} ${dragCount === 1 ? 'file' : 'files'}`
      : 'Release to add files'
    : 'Drop files or a single .md here';

  const transition = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 380, damping: 30 };

  return (
    <>
      <motion.button
        type="button"
        className={`dropzone${dragging ? ' is-dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        animate={{
          borderColor: dragging ? 'var(--ink)' : 'var(--hairline-color)',
          backgroundColor: dragging ? 'var(--surface)' : 'var(--paper)',
          borderWidth: dragging ? 1.5 : 1,
          scale: dragging && !reduce ? 1.01 : 1,
        }}
        transition={transition}
      >
        <span className="dropzone__title">{title}</span>
        <span className="dropzone__hint mono">Click to browse · flat file names only</span>
      </motion.button>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        onChange={onChange}
        aria-label="Choose files to add"
      />
    </>
  );
}
