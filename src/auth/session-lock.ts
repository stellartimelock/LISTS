// In-process unlock. Root back backgrounds the task and keeps the derived key.
// A cold process is a different path (keystore). This module only decides
// whether the process that is still alive should stay unlocked.

export const DEFAULT_BACKGROUND_TIMEOUT_MS = 15 * 60 * 1000;

export type LockMode = "timeout" | "until-lock";

export const LOCK_POLICY_KEY = "stl_lock_policy";

export interface SessionSnapshot {
  unlocked: boolean;
  derivedKey: Uint8Array | null;
  backgroundedAt: number | null;
  mode: LockMode;
  timeoutMs: number;
  /** Phone locked while this process was away. Ignored unless mode is until-lock. */
  phoneLockedWhileAway: boolean;
}

export interface RootBackDecision {
  action: "moveTaskToBack";
  session: SessionSnapshot;
}

export function parseLockPolicy(raw: string | null | undefined): LockMode {
  return raw === "until-lock" ? "until-lock" : "timeout";
}

export function serializeLockPolicy(mode: LockMode): string {
  return mode === "until-lock" ? "until-lock" : "timeout";
}

/** System back on the root screen must not finish the activity. */
export function applyRootBack(session: SessionSnapshot): RootBackDecision {
  return {
    action: "moveTaskToBack",
    session: { ...session, derivedKey: session.derivedKey },
  };
}

export function applyBackground(session: SessionSnapshot, now: number): SessionSnapshot {
  if (!session.unlocked) return { ...session, backgroundedAt: null };
  return { ...session, backgroundedAt: now };
}

export function applyForeground(session: SessionSnapshot, now: number): SessionSnapshot {
  if (!session.unlocked) {
    return { ...session, backgroundedAt: null, phoneLockedWhileAway: false };
  }
  if (session.mode === "until-lock") {
    if (session.phoneLockedWhileAway) return lockSession(session);
    return { ...session, backgroundedAt: null, phoneLockedWhileAway: false };
  }
  const started = session.backgroundedAt;
  if (started != null && now - started >= session.timeoutMs) return lockSession(session);
  return { ...session, backgroundedAt: null, phoneLockedWhileAway: false };
}

function lockSession(session: SessionSnapshot): SessionSnapshot {
  return {
    ...session,
    unlocked: false,
    derivedKey: null,
    backgroundedAt: null,
    phoneLockedWhileAway: false,
  };
}
