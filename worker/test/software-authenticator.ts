// A software WebAuthn authenticator for tests. It makes a real P-256 key pair and
// builds the same JSON the browser hands @simplewebauthn/browser: a registration with
// attestation format "none" and an assertion signed with ECDSA over
// authenticatorData || SHA-256(clientDataJSON). Nothing in @simplewebauthn is mocked,
// so the server's real verification runs against these payloads.

import { bytesToB64Url, b64UrlToBytes } from '../src/base64';

const FLAG_UP = 0x01;
const FLAG_UV = 0x04;
const FLAG_AT = 0x40;

/** Encodes the small CBOR subset WebAuthn payloads use: uints, negative ints, bytes, text, arrays, maps. */
export function cbor(value: unknown): Uint8Array {
  const out: number[] = [];
  const head = (major: number, n: number) => {
    const m = major << 5;
    if (n < 24) out.push(m | n);
    else if (n < 0x100) out.push(m | 24, n);
    else if (n < 0x10000) out.push(m | 25, n >> 8, n & 0xff);
    else out.push(m | 26, (n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff);
  };
  const write = (v: unknown): void => {
    if (typeof v === 'number') {
      if (v >= 0) head(0, v);
      else head(1, -1 - v);
    } else if (v instanceof Uint8Array) {
      head(2, v.length);
      out.push(...v);
    } else if (typeof v === 'string') {
      const bytes = new TextEncoder().encode(v);
      head(3, bytes.length);
      out.push(...bytes);
    } else if (Array.isArray(v)) {
      head(4, v.length);
      v.forEach(write);
    } else if (v instanceof Map) {
      head(5, v.size);
      for (const [k, item] of v) {
        write(k);
        write(item);
      }
    } else {
      throw new Error(`cbor: unsupported value ${String(v)}`);
    }
  };
  write(value);
  return new Uint8Array(out);
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', data));
}

/** Raw ECDSA P1363 (r || s) to the DER form authenticators send. */
function toDer(raw: Uint8Array): Uint8Array {
  const int = (bytes: Uint8Array) => {
    let start = 0;
    while (start < bytes.length - 1 && bytes[start] === 0) start++;
    const trimmed = bytes.subarray(start);
    const pad = trimmed[0]! & 0x80 ? 1 : 0;
    return concat(new Uint8Array([0x02, trimmed.length + pad]), new Uint8Array(pad), trimmed);
  };
  const body = concat(int(raw.subarray(0, 32)), int(raw.subarray(32, 64)));
  return concat(new Uint8Array([0x30, body.length]), body);
}

export interface SoftwareAuthenticator {
  /** The credential id, base64url. */
  readonly credentialId: string;
  /** Builds the JSON the browser returns from navigator.credentials.create(). */
  register(options: { challenge: string; rpId: string; origin: string }): Promise<Record<string, unknown>>;
  /** Builds the JSON the browser returns from navigator.credentials.get(). */
  assert(options: {
    challenge: string;
    rpId: string;
    origin: string;
    signCount: number;
    userHandle?: string;
    /** Overrides the credential id (for unknown-passkey tests). */
    credentialId?: string;
  }): Promise<Record<string, unknown>>;
}

/**
 * A fresh authenticator with its own P-256 key. `credentialId` is random unless given.
 * `register` must run before `assert`; the signing key is the one registration created.
 */
export async function createSoftwareAuthenticator(): Promise<SoftwareAuthenticator & { publicKeyCose: Uint8Array }> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as { x: string; y: string };
  const credentialIdBytes = crypto.getRandomValues(new Uint8Array(16));
  const credentialId = bytesToB64Url(credentialIdBytes);

  const coseKey = new Map<number, unknown>([
    [1, 2], // kty: EC2
    [3, -7], // alg: ES256
    [-1, 1], // crv: P-256
    [-2, b64UrlToBytes(jwk.x)],
    [-3, b64UrlToBytes(jwk.y)],
  ]);
  const publicKeyCose = cbor(coseKey);

  const rpIdHash = async (rpId: string) => sha256(new TextEncoder().encode(rpId));
  const u32 = (n: number) => new Uint8Array([(n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]);
  const clientData = (type: string, challenge: string, origin: string) =>
    new TextEncoder().encode(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

  return {
    credentialId,
    publicKeyCose,
    async register({ challenge, rpId, origin }) {
      const clientDataJSON = clientData('webauthn.create', challenge, origin);
      const idLen = new Uint8Array([(credentialIdBytes.length >> 8) & 0xff, credentialIdBytes.length & 0xff]);
      const authData = concat(
        await rpIdHash(rpId),
        new Uint8Array([FLAG_UP | FLAG_UV | FLAG_AT]),
        u32(0),
        new Uint8Array(16), // AAGUID: zero for software authenticators
        idLen,
        credentialIdBytes,
        publicKeyCose,
      );
      const attestationObject = cbor(new Map<string, unknown>([
        ['fmt', 'none'],
        ['attStmt', new Map()],
        ['authData', authData],
      ]));
      return {
        id: credentialId,
        rawId: credentialId,
        type: 'public-key',
        authenticatorAttachment: 'platform',
        clientExtensionResults: {},
        response: {
          clientDataJSON: bytesToB64Url(clientDataJSON),
          attestationObject: bytesToB64Url(attestationObject),
          transports: ['internal'],
        },
      };
    },
    async assert(opts) {
      const id = opts.credentialId ?? credentialId;
      const clientDataJSON = clientData('webauthn.get', opts.challenge, opts.origin);
      const authenticatorData = concat(await rpIdHash(opts.rpId), new Uint8Array([FLAG_UP | FLAG_UV]), u32(opts.signCount));
      const signed = concat(authenticatorData, await sha256(clientDataJSON));
      const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, signed));
      return {
        id,
        rawId: id,
        type: 'public-key',
        authenticatorAttachment: 'platform',
        clientExtensionResults: {},
        response: {
          clientDataJSON: bytesToB64Url(clientDataJSON),
          authenticatorData: bytesToB64Url(authenticatorData),
          signature: bytesToB64Url(toDer(raw)),
          userHandle: opts.userHandle,
        },
      };
    },
  };
}
