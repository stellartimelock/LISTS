// Seed stays in process memory only. Biometrics may cache the derived key, never the seed.

import { secretSeedRaw } from "@/src/auth/stellar-secret";

let seed: string | null = null;
let derivedKey: Uint8Array | null = null;
let unlocked = false;

export function setSessionSeed(value: string): void {
  const trimmed = value.trim();
  const raw = secretSeedRaw(trimmed);
  if (derivedKey) derivedKey.fill(0);
  seed = trimmed;
  derivedKey = raw;
  unlocked = !!raw && raw.length === 32;
}

/** Restore an unlock from the keystore wrap. Does not keep a seed string. */
export function setSessionDerivedKey(key: Uint8Array): void {
  if (key.length !== 32) {
    unlocked = false;
    return;
  }
  if (derivedKey) derivedKey.fill(0);
  derivedKey = new Uint8Array(key);
  seed = null;
  unlocked = true;
}

export function clearSessionSeed(): void {
  if (derivedKey) derivedKey.fill(0);
  seed = null;
  derivedKey = null;
  unlocked = false;
}

export function getSessionSeed(): string | null {
  return seed;
}

export function getDerivedKey(): Uint8Array | null {
  return derivedKey ? new Uint8Array(derivedKey) : null;
}

export function isAuthUnlocked(): boolean {
  return unlocked;
}

export function markUnlocked(): void {
  unlocked = true;
}
