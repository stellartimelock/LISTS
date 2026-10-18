// Read a Stellar secret seed from the StellarTimeLock wallet PICK_KEY result.
// The seed is a return value for the masked field only.
// Do not log it, copy it to the clipboard, or write it to storage here.

import { isValidSecretSeed, normalizeSecretSeed } from "./stellar-secret";

/** StellarTimeLock wallet applicationId. The picker action is namespaced under wallet.* */
export const STELLAR_TIMELOCK_PACKAGE = "com.stellartimelock";
export const WALLET_PICK_KEY_ACTION = "com.stellartimelock.wallet.action.PICK_KEY";
export const WALLET_PICK_KEY_PERMISSION = "com.stellartimelock.wallet.permission.PICK_KEY";
/** Caller the wallet allowlists. Must match android applicationId. */
export const STELLAR_OS_APPLICATION_ID = "com.stellartimelock.lists";

/** RESULT_OK from android.app.Activity. */
const RESULT_OK = -1;
/** RESULT_CANCELED. */
const RESULT_CANCELED = 0;

export type WalletPickerPayload = {
  resultCode?: number;
  requestId?: string;
  extra?: unknown;
};

export type WalletPickOutcome =
  | { status: "ok"; secretSeed: string }
  | { status: "cancelled" }
  | { status: "error"; message: string };

function extraString(extra: unknown, key: string): string {
  if (!extra || typeof extra !== "object") return "";
  const value = (extra as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

/** Map a PICK_KEY activity result. resultCode 0 with an error extra is an error, not a cancel. */
export function outcomeFromWalletPick(result: WalletPickerPayload): WalletPickOutcome {
  const walletError = extraString(result.extra, "error").trim();
  if (result.resultCode === RESULT_CANCELED) {
    if (walletError) return { status: "error", message: walletError };
    return { status: "cancelled" };
  }
  const sentId = typeof result.requestId === "string" ? result.requestId : "";
  const echoedId = extraString(result.extra, "requestId");
  if (sentId && echoedId !== sentId) {
    return { status: "error", message: walletError || "StellarTimeLock returned a mismatched request." };
  }
  const secretSeed = secretFromWalletPickerResult(result);
  if (!secretSeed) {
    return { status: "error", message: walletError || "StellarTimeLock didn't return a secret seed." };
  }
  return { status: "ok", secretSeed };
}

/**
 * The wallet returns requestId, keyId, label, and secret after its own
 * fingerprint check. Only `secret` is used, and only when it is a valid S… seed.
 */
export function secretFromWalletPickerResult(result: WalletPickerPayload): string | null {
  if (result.resultCode === RESULT_CANCELED) return null;
  if (result.resultCode !== undefined && result.resultCode !== RESULT_OK) return null;
  if (!result.extra || typeof result.extra !== "object") return null;
  const secret = (result.extra as Record<string, unknown>).secret;
  if (typeof secret !== "string") return null;
  const normalized = normalizeSecretSeed(secret);
  return isValidSecretSeed(normalized) ? normalized : null;
}

/**
 * Read clipboard text for a seed field, then clear the clipboard.
 * `clear` runs after a successful read, including when the clip is empty.
 */
export async function takeClipboardText(
  read: () => Promise<string | null | undefined>,
  clear: () => Promise<void>,
): Promise<string | null> {
  const raw = await read();
  const value = typeof raw === "string" ? raw.trim() : "";
  await clear();
  return value ? value : null;
}
