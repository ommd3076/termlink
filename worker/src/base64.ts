// Byte-safe base64 helpers. Only universal APIs (btoa, atob, TextEncoder,
// TextDecoder, Uint8Array) are used so this module can be shared with the SPA.

const CHUNK = 0x8000;
const B64_RE = /^[A-Za-z0-9+/]*={0,2}$/;

export function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export function b64ToBytes(b64: string): Uint8Array {
  if (!isValidB64(b64)) {
    throw new Error('invalid base64 input');
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function utf8ToB64(text: string): string {
  return bytesToB64(new TextEncoder().encode(text));
}

export function b64ToUtf8(b64: string): string {
  return new TextDecoder('utf-8').decode(b64ToBytes(b64));
}

export function isValidB64(s: string): boolean {
  return B64_RE.test(s) && s.length % 4 === 0;
}

export function decodedLength(b64: string): number {
  if (b64.length === 0) return 0;
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor(b64.length / 4) * 3 - padding;
}

/**
 * True when the bytes are text Termlink can show: no NUL byte anywhere and valid
 * UTF-8. A leading byte-order mark is valid. UTF-16 and binary formats fail.
 */
export function isTextBytes(bytes: Uint8Array): boolean {
  if (bytes.indexOf(0) !== -1) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}
export function looksBinary(bytes: Uint8Array): boolean {
  const scanLength = Math.min(bytes.length, 8000);
  for (let i = 0; i < scanLength; i++) {
    if (bytes[i] === 0) return true;
  }
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return false;
  } catch {
    return true;
  }
}

/** Unpadded base64url (RFC 4648 section 5), the encoding WebAuthn uses for ids and keys. */
export function bytesToB64Url(bytes: Uint8Array): string {
  return bytesToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64UrlToBytes(s: string): Uint8Array {
  const std = s.replace(/-/g, '+').replace(/_/g, '/');
  return b64ToBytes(std + '='.repeat((4 - (std.length % 4)) % 4));
}

/** `byteLength` random bytes as unpadded base64url. */
export function randomB64Url(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToB64Url(bytes);
}
