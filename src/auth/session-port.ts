// Real storage for the signed-in session: expo-secure-store (Android Keystore backed).
// Kept apart from session-store.ts so tests never import native modules.

import type { Sha512 } from "@/src/auth/ed25519";
import type { SessionPort } from "@/src/auth/session-store";

export const secureSessionPort: SessionPort = {
  async get(key) {
    const SecureStore = await import("expo-secure-store");
    return SecureStore.getItemAsync(key);
  },
  async set(key, value) {
    const SecureStore = await import("expo-secure-store");
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key) {
    const SecureStore = await import("expo-secure-store");
    await SecureStore.deleteItemAsync(key);
  },
};

export const expoSha512: Sha512 = async (data) => {
  const Crypto = await import("expo-crypto");
  return new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA512, new Uint8Array(data)));
};
