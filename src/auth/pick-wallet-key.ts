// Launch the StellarTimeLock wallet key picker (startActivityForResult).
// The secret stays in the caller's masked field. It is never logged,
// copied to the clipboard, or written to storage here.

import * as Clipboard from "expo-clipboard";
import { NativeModules, Platform } from "react-native";

import {
  outcomeFromWalletPick,
  takeClipboardText,
  type WalletPickOutcome,
  type WalletPickerPayload,
} from "@/src/auth/wallet-key-picker";

export type { WalletPickOutcome };

type NativeClip = { clearClipboard?: () => Promise<boolean> };

type WalletKeyPickerNative = {
  isInstalled: () => Promise<boolean>;
  pickKey: () => Promise<WalletPickerPayload>;
};

function walletPicker(): WalletKeyPickerNative | null {
  const mod = NativeModules.WalletKeyPicker as WalletKeyPickerNative | undefined;
  if (!mod?.isInstalled || !mod?.pickKey) return null;
  return mod;
}

export async function isStellarTimeLockInstalled(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const picker = walletPicker();
  if (!picker) return false;
  try {
    return await picker.isInstalled();
  } catch {
    return false;
  }
}

export async function pickSecretFromStellarTimeLock(): Promise<WalletPickOutcome> {
  if (Platform.OS !== "android") {
    return { status: "error", message: "StellarTimeLock opens from the Android app." };
  }
  const picker = walletPicker();
  if (!picker) {
    return { status: "error", message: "StellarTimeLock isn't installed." };
  }
  let result: WalletPickerPayload;
  try {
    // Native code calls setPackage("com.stellartimelock") and startActivityForResult.
    result = await picker.pickKey();
  } catch (e) {
    const code = e && typeof e === "object" && "code" in e ? String((e as { code?: string }).code) : "";
    if (code === "DENIED") {
      return { status: "error", message: "StellarTimeLock didn't allow this app to pick a key." };
    }
    return { status: "error", message: "StellarTimeLock isn't installed." };
  }
  return outcomeFromWalletPick(result);
}

async function clearClipboardNow(): Promise<void> {
  const native = NativeModules.VaultKeystore as NativeClip | undefined;
  if (native?.clearClipboard) {
    try {
      await native.clearClipboard();
    } catch {
      /* expo-clipboard clear below still runs */
    }
  }
  try {
    await Clipboard.setStringAsync("");
  } catch {
    /* the field already has the value; clearing is best-effort after that */
  }
}

/** Put clipboard text into the seed field, then clear the clipboard. */
export async function pasteSeedFromClipboard(): Promise<
  { status: "ok"; secretSeed: string } | { status: "empty" } | { status: "error"; message: string }
> {
  try {
    const secretSeed = await takeClipboardText(
      () => Clipboard.getStringAsync(),
      clearClipboardNow,
    );
    if (!secretSeed) return { status: "empty" };
    return { status: "ok", secretSeed };
  } catch {
    return { status: "error", message: "Couldn't read the clipboard." };
  }
}
