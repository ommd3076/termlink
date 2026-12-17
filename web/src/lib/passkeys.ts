import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { loginOptions, loginVerify, PublicApiError, registerOptions, registerVerify, unwrapOptions } from './publicApi';

export const UNSUPPORTED_MESSAGE =
  "This browser can't use passkeys. Try a current version of Chrome, Edge, Safari or Firefox.";
const CANCELLED_MESSAGE = 'The passkey prompt was closed or timed out. Try again.';
const EXISTING_MESSAGE = 'A passkey for this device already exists. Sign in with it instead.';

export function passkeysSupported(): boolean {
  try {
    return browserSupportsWebAuthn();
  } catch {
    return false;
  }
}

/** Maps browser and network failures to a message the person can act on. */
function describe(err: unknown, fallback: string): string {
  if (err instanceof PublicApiError) return err.message;
  if (err instanceof Error) {
    if (err.name === 'NotAllowedError' || err.name === 'AbortError') return CANCELLED_MESSAGE;
    if (err.name === 'InvalidStateError') return EXISTING_MESSAGE;
    if (err.name === 'NotSupportedError') return UNSUPPORTED_MESSAGE;
  }
  return fallback;
}

/** Creates an account with a new passkey. Resolves with a message on failure. */
export async function createAccountWithPasskey(displayName: string): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!passkeysSupported()) return { ok: false, message: UNSUPPORTED_MESSAGE };
  try {
    const options = unwrapOptions<PublicKeyCredentialCreationOptionsJSON>(await registerOptions(displayName));
    const credential = await startRegistration({ optionsJSON: options });
    await registerVerify(credential);
    return { ok: true };
  } catch (err: unknown) {
    return { ok: false, message: describe(err, "Couldn't create the account. Try again.") };
  }
}

/** Signs in with an existing passkey. Resolves with a message on failure. */
export async function signInWithPasskey(): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!passkeysSupported()) return { ok: false, message: UNSUPPORTED_MESSAGE };
  try {
    const options = unwrapOptions<PublicKeyCredentialRequestOptionsJSON>(await loginOptions());
    const assertion = await startAuthentication({ optionsJSON: options });
    await loginVerify(assertion);
    return { ok: true };
  } catch (err: unknown) {
    return { ok: false, message: describe(err, "Couldn't sign you in. Try again.") };
  }
}
