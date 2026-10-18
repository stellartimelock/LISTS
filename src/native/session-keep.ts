// Android bridge for persistable folder grants, keystore wrap, and seed autofill.

import { NativeModules, Platform } from "react-native";

import { base64ToBytes, bytesToBase64, type KeystorePort, type WrappedDerivedKey } from "@/src/auth/keystore-unlock";
import type { PersistedUriPermission } from "@/src/save/folder-permission";

interface WrappedRecord {
  iv?: string;
  ciphertext?: string;
}

interface SessionKeepNative {
  pickSaveTree(suggestedRelativePath: string): Promise<string | null>;
  pickOpenDocument?: (suggestedRelativePath: string) => Promise<string | null>;
  takePersistable(uri: string): Promise<boolean>;
  persistedUriPermissions(): Promise<PersistedUriPermission[]>;
  moveTaskToBack(): Promise<boolean>;
  wrapDerivedKey(base64Key: string): Promise<WrappedRecord | null>;
  unwrapDerivedKey(): Promise<string | null>;
  hasWrappedKey(): Promise<boolean>;
  deleteWrappedKey(): Promise<boolean>;
  consumeLockedWhileAway(): Promise<boolean>;
  bindSeedField(viewTag: number): Promise<boolean>;
  refillSeedField(viewTag: number): Promise<boolean>;
  shareDocument?(uri: string, mimeType: string, title: string): Promise<boolean>;
}

function nativeModule(): SessionKeepNative | null {
  if (Platform.OS !== "android") return null;
  const mod = NativeModules.SessionKeep as SessionKeepNative | undefined;
  if (!mod?.persistedUriPermissions || !mod.takePersistable) return null;
  return mod;
}

export function getSessionKeep(): SessionKeepNative | null {
  return nativeModule();
}

export async function moveTaskToBack(): Promise<boolean> {
  const native = nativeModule();
  if (!native) return false;
  try {
    return await native.moveTaskToBack();
  } catch {
    return false;
  }
}

export async function bindSeedField(viewTag: number): Promise<void> {
  const native = nativeModule();
  if (!native) return;
  try {
    await native.bindSeedField(viewTag);
  } catch {
    /* autofill hints are best-effort */
  }
}

export async function refillSeedField(viewTag: number): Promise<void> {
  const native = nativeModule();
  if (!native) return;
  try {
    await native.refillSeedField(viewTag);
  } catch {
    /* a second fill is best-effort */
  }
}

export async function pickOpenDocument(suggestedRelativePath: string): Promise<string | null> {
  const native = nativeModule();
  if (native?.pickOpenDocument) {
    try {
      return (await native.pickOpenDocument(suggestedRelativePath)) || null;
    } catch {
      return null;
    }
  }
  try {
    const DocumentPicker = await import("expo-document-picker");
    const res = await DocumentPicker.getDocumentAsync({
      type: ["application/json", "*/*"],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return null;
    return res.assets[0].uri;
  } catch {
    return null;
  }
}

export async function hasWrappedKey(): Promise<boolean> {
  const native = nativeModule();
  if (!native) return false;
  try {
    return await native.hasWrappedKey();
  } catch {
    return false;
  }
}

export async function deleteWrappedKey(): Promise<void> {
  const native = nativeModule();
  if (!native) return;
  try {
    await native.deleteWrappedKey();
  } catch {
    /* sign-out still clears memory */
  }
}

export async function consumeLockedWhileAway(): Promise<boolean> {
  const native = nativeModule();
  if (!native) return false;
  try {
    return await native.consumeLockedWhileAway();
  } catch {
    return false;
  }
}

export async function shareDocument(uri: string, mimeType: string, title: string): Promise<boolean> {
  const native = nativeModule();
  if (native?.shareDocument) {
    try {
      return await native.shareDocument(uri, mimeType, title);
    } catch {
      return false;
    }
  }
  try {
    const { Share } = await import("react-native");
    await Share.share({ url: uri, title, message: title });
    return true;
  } catch {
    return false;
  }
}

export function androidKeystorePort(): KeystorePort {
  return {
    async wrap(derivedKey: Uint8Array): Promise<WrappedDerivedKey | null> {
      const native = nativeModule();
      if (!native) return null;
      const record = await native.wrapDerivedKey(bytesToBase64(derivedKey));
      if (!record?.iv || !record.ciphertext) return null;
      return { iv: record.iv, ciphertext: record.ciphertext };
    },
    async unwrap(): Promise<Uint8Array | null> {
      const native = nativeModule();
      if (!native) return null;
      const encoded = await native.unwrapDerivedKey();
      if (!encoded) return null;
      const bytes = base64ToBytes(encoded);
      return bytes.length === 32 ? bytes : null;
    },
    async hasWrap(): Promise<boolean> {
      return hasWrappedKey();
    },
    async deleteWrap(): Promise<void> {
      await deleteWrappedKey();
    },
  };
}
