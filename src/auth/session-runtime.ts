// Process-lifetime lock clock. The derived key itself lives in seed-memory.

import { clearSessionSeed, isAuthUnlocked } from "@/src/auth/seed-memory";
import {
  DEFAULT_BACKGROUND_TIMEOUT_MS,
  applyBackground,
  applyForeground,
  parseLockPolicy,
  type LockMode,
  type SessionSnapshot,
} from "@/src/auth/session-lock";

let mode: LockMode = "timeout";
let timeoutMs = DEFAULT_BACKGROUND_TIMEOUT_MS;
let backgroundedAt: number | null = null;

export function setLockPolicy(next: LockMode, timeout: number = DEFAULT_BACKGROUND_TIMEOUT_MS): void {
  mode = next;
  timeoutMs = timeout;
}

export function getLockPolicy(): { mode: LockMode; timeoutMs: number } {
  return { mode, timeoutMs };
}

export function applyStoredLockPolicy(raw: string | null | undefined): LockMode {
  const next = parseLockPolicy(raw);
  setLockPolicy(next);
  return next;
}

function snapshot(phoneLockedWhileAway: boolean): SessionSnapshot {
  return {
    unlocked: isAuthUnlocked(),
    derivedKey: null,
    backgroundedAt,
    mode,
    timeoutMs,
    phoneLockedWhileAway,
  };
}

export function noteBackground(now: number): void {
  backgroundedAt = applyBackground(snapshot(false), now).backgroundedAt;
}

/** Returns false when the background timeout or phone lock ended the session. */
export function noteForeground(now: number, phoneLockedWhileAway: boolean): boolean {
  const before = isAuthUnlocked();
  const next = applyForeground(snapshot(phoneLockedWhileAway), now);
  backgroundedAt = next.backgroundedAt;
  if (before && !next.unlocked) {
    clearSessionSeed();
    return false;
  }
  return isAuthUnlocked();
}
