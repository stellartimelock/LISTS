// Android Keystore holds a wrapped derived key. The plain seed is never stored.

import { secretSeedRaw, normalizeSecretSeed } from "@/src/auth/stellar-secret";
import { setSessionDerivedKey } from "@/src/auth/seed-memory";

export interface WrappedDerivedKey {
  iv: string;
  ciphertext: string;
}

export interface KeystorePort {
  /** Encrypt and store the derived key. Null when the user cancels the prompt. */
  wrap(derivedKey: Uint8Array): Promise<WrappedDerivedKey | null>;
  unwrap(): Promise<Uint8Array | null>;
  hasWrap(): Promise<boolean>;
  deleteWrap(): Promise<void>;
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  if (typeof btoa === "function") return btoa(bin);
  throw new Error("base64 is not available");
}

export function base64ToBytes(value: string): Uint8Array {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(value, "base64"));
  if (typeof atob !== "function") throw new Error("base64 is not available");
  const bin = atob(value);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i]!.toString(16).padStart(2, "0");
  return out;
}

/** True when a stored record contains the seed or the raw derived key in the clear. */
export function recordLeaksSeed(record: WrappedDerivedKey, seed: string, raw: Uint8Array): boolean {
  const parts = [record.iv, record.ciphertext];
  const normalized = normalizeSecretSeed(seed);
  if (parts.some((part) => part.includes(normalized) || part.includes(seed))) return true;
  const rawB64 = bytesToBase64(raw);
  const rawHex = toHex(raw);
  return parts.some((part) => part === rawB64 || part === rawHex || part.includes(rawHex));
}

/**
 * Wrap the derived key and refuse the write if the record would contain the seed.
 * Returns "skipped" when the user dismisses the device prompt.
 */
export async function storeDerivedKey(
  seed: string,
  port: KeystorePort,
): Promise<"stored" | "skipped"> {
  const raw = secretSeedRaw(seed);
  if (!raw) throw new Error("invalid seed");
  try {
    const record = await port.wrap(raw);
    if (!record) return "skipped";
    if (recordLeaksSeed(record, seed, raw)) {
      await port.deleteWrap();
      throw new Error("Refusing to store a record that contains the seed.");
    }
    return "stored";
  } finally {
    raw.fill(0);
  }
}

/** Cold start: BIOMETRIC_STRONG unwraps the derived key. No PIN fallback. No seed. */
export async function unlockWithStoredKey(port: KeystorePort): Promise<boolean> {
  const key = await port.unwrap();
  if (!key || key.length !== 32) return false;
  try {
    setSessionDerivedKey(key);
    return true;
  } finally {
    key.fill(0);
  }
}
