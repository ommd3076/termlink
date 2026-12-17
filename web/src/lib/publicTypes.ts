// Public (no admin key) API shapes. Keep in sync with the worker contract in the product spec.

export type OwnerKind = 'admin' | 'user' | 'guest';

export interface PublicDropFile {
  path: string;
  size: number;
  language: string | null;
  content: string;
}

export interface PublicDrop {
  code: string;
  title: string;
  owner_kind: OwnerKind;
  created_at: number;
  /** Unix seconds, or null when the owner keeps the drop. */
  expires_at: number | null;
  files: PublicDropFile[];
  total_bytes: number;
}

export interface SessionUser {
  id: string;
  display_name: string;
}

export interface MyDrop {
  code: string;
  title: string;
  created_at: number;
  expires_at: number | null;
  total_bytes: number;
  file_count: number;
  pull_count: number;
}
