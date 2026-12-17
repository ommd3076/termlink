import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { isUnauthorized } from '../../lib/api';
import { useApi } from '../../lib/ApiContext';
import type { DropDetail } from '../../lib/types';

export interface DraftFile {
  id: string;
  filename: string;
  content_b64: string;
  size_bytes: number;
  is_binary: boolean;
  included: boolean;
}

export interface StudioDraft {
  slug: string;
  title: string;
  tags: string;
  customMarkdown: string | null;
  /** Original filename of the markdown body; null when loaded or unnamed. */
  markdownName: string | null;
  files: DraftFile[];
}

export type DraftLoad =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string };

export const LOAD_ERROR_MESSAGE = "Couldn't load this drop.";

let fileSeq = 0;

/** Stable client-side key for a draft file row. */
export function nextFileId(): string {
  fileSeq += 1;
  return `draft-file-${fileSeq}`;
}

export function emptyDraft(): StudioDraft {
  return { slug: '', title: '', tags: '', customMarkdown: null, markdownName: null, files: [] };
}

export function draftFromDetail(detail: DropDetail): StudioDraft {
  return {
    slug: detail.slug,
    title: detail.title,
    tags: detail.tags,
    customMarkdown: detail.custom_markdown,
    markdownName: null,
    files: detail.files.map((f) => ({
      id: nextFileId(),
      filename: f.filename,
      content_b64: f.content_b64,
      size_bytes: f.size_bytes,
      is_binary: f.is_binary === 1,
      included: true,
    })),
  };
}

/** Serialized persisted fields, used to detect unsaved changes. */
function snapshot(d: StudioDraft): string {
  return JSON.stringify({
    slug: d.slug,
    title: d.title,
    tags: d.tags,
    customMarkdown: d.customMarkdown,
    files: d.files.map((f) => [f.filename, f.content_b64, f.is_binary, f.included]),
  });
}

export interface StudioDraftState {
  draft: StudioDraft;
  setDraft: Dispatch<SetStateAction<StudioDraft>>;
  load: DraftLoad;
  dirty: boolean;
}

/**
 * Draft state for the Drop Studio. In edit mode (editingSlug set) the stored
 * drop is fetched once and becomes the clean baseline; in create mode the
 * baseline is the empty draft. Must sit inside ApiContext.
 */
export function useStudioDraft(editingSlug: string | null): StudioDraftState {
  const { api, signOut } = useApi();
  const [draft, setDraft] = useState<StudioDraft>(emptyDraft);
  const [baseline, setBaseline] = useState<string>(() => snapshot(emptyDraft()));
  const [load, setLoad] = useState<DraftLoad>(() =>
    editingSlug === null ? { status: 'ready' } : { status: 'loading' },
  );

  useEffect(() => {
    if (editingSlug === null) return;
    let cancelled = false;
    setLoad({ status: 'loading' });
    api
      .getDrop(editingSlug)
      .then((detail) => {
        if (cancelled) return;
        const next = draftFromDetail(detail);
        setDraft(next);
        setBaseline(snapshot(next));
        setLoad({ status: 'ready' });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) {
          signOut();
          return;
        }
        setLoad({ status: 'error', message: LOAD_ERROR_MESSAGE });
      });
    return () => {
      cancelled = true;
    };
  }, [api, signOut, editingSlug]);

  const dirty = useMemo(
    () => load.status === 'ready' && snapshot(draft) !== baseline,
    [draft, baseline, load],
  );

  return { draft, setDraft, load, dirty };
}
