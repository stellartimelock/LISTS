// Stay signed in (1.2.2). The seed is asked for once per install.
//
// What is kept, and where:
//   - expo-secure-store (Android Keystore backed), key `stl_lists_session_v1`:
//       { v: 1, g: "G…" public key, at: ISO time }
//   - Nothing else. The seed is never written anywhere (not plain app storage, the secure store,
//     files, logs or saves). The derived key is not kept either: nothing in Mega List
//     needs it (saves are plain JSON), so only the public G key identifies the session.
// Sign out deletes the record. Uninstall removes it with the app (allowBackup is false).
//
// All storage goes through a SessionPort so tests can prove what gets written.

import { ed25519PublicKey, type Sha512 } from "@/src/auth/ed25519";
import { encodeAccountId, isValidAccountId, normalizeSecretSeed, secretSeedRaw } from "@/src/auth/stellar-secret";

export const SESSION_STORE_KEY = "stl_lists_session_v1";

export interface StoredSession {
  v: 1;
  /** Stellar public key (G…). Public, not a secret. */
  g: string;
  at: string;
}

export interface SessionPort {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

let current: StoredSession | null = null;

export function isSignedIn(): boolean {
  return current !== null;
}

export function signedInKey(): string | null {
  return current ? current.g : null;
}

/** Short form for the UI, for example G12345…ABCDEF. */
export function shortAccountId(g: string): string {
  return g.length > 14 ? `${g.slice(0, 6)}…${g.slice(-6)}` : g;
}

/** Forget the in-memory session only (a cold start does this). Storage is untouched. */
export function resetSessionMemory(): void {
  current = null;
}

function parseSession(raw: string | null): StoredSession | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredSession>;
    if (value && value.v === 1 && typeof value.g === "string" && isValidAccountId(value.g)) {
      return { v: 1, g: value.g, at: typeof value.at === "string" ? value.at : "" };
    }
  } catch {
    /* a damaged record counts as signed out */
  }
  return null;
}

/** Cold start: read the saved session. Returns true when the user is still signed in. */
export async function restoreSession(port: SessionPort): Promise<boolean> {
  if (current) return true;
  try {
    current = parseSession(await port.get(SESSION_STORE_KEY));
  } catch {
    current = null;
  }
  return current !== null;
}

async function persist(g: string, port: SessionPort): Promise<StoredSession> {
  const record: StoredSession = { v: 1, g, at: new Date().toISOString() };
  await port.set(SESSION_STORE_KEY, JSON.stringify(record));
  current = record;
  return record;
}

/**
 * Sign in with a seed (S…). Derives the public key, saves only that, and drops the seed.
 * Throws on an invalid seed.
 */
export async function signInWithSeed(seed: string, port: SessionPort, sha512: Sha512): Promise<StoredSession> {
  const raw = secretSeedRaw(normalizeSecretSeed(seed));
  if (!raw) throw new Error("That doesn't look like a valid Stellar seed.");
  try {
    return await signInWithRawKey(raw, port, sha512);
  } finally {
    raw.fill(0);
  }
}

/** Sign in from the 32 raw key bytes (used once to adopt an older fingerprint unlock). */
export async function signInWithRawKey(raw: Uint8Array, port: SessionPort, sha512: Sha512): Promise<StoredSession> {
  const g = encodeAccountId(await ed25519PublicKey(raw, sha512));
  return persist(g, port);
}

/** Sign out: wipe the saved session. */
export async function signOutSession(port: SessionPort): Promise<void> {
  current = null;
  try {
    await port.remove(SESSION_STORE_KEY);
  } catch {
    /* memory is already cleared; a later launch re-checks the store */
  }
}
