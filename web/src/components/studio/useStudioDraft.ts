import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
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

/**
 * Serialized persisted fields, used to detect unsaved changes. The slug is left
 * out: in edit mode it cannot change, and in create mode the issued code is
 * tracked separately so a fresh code never counts as an edit.
 */
function snapshot(d: StudioDraft): string {
  return JSON.stringify({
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
  /**
   * Puts a server-issued code into the slug. With onlyIfEmpty the code is
   * applied only when the field is still blank, so typing wins over a late reply.
   */
  issueCode: (code: string, onlyIfEmpty?: boolean) => void;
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

  const [issued, setIssued] = useState('');

  const issueCode = useCallback((code: string, onlyIfEmpty = false) => {
    setIssued(code);
    setDraft((d) => (onlyIfEmpty && d.slug !== '' ? d : { ...d, slug: code }));
  }, []);

  const dirty = useMemo(() => {
    if (load.status !== 'ready') return false;
    if (snapshot(draft) !== baseline) return true;
    return editingSlug === null && draft.slug !== issued;
  }, [draft, baseline, load, editingSlug, issued]);

  return { draft, setDraft, load, dirty, issueCode };
}
