// Stellar secret-seed (strkey) helpers for local-only onboarding.
// Format: S…, 56 chars, RFC 4648 base32 + CRC16-XModem (SEP-0023 / strkey).
// expo-crypto is loaded only when generating a seed so checks stay importable in tests.

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** StrKey version byte for ed25519 secret seed. */
const VERSION_SEED = 18 << 3; // 0x90
/** StrKey version byte for an ed25519 account id (G…). */
const VERSION_ACCOUNT = 6 << 3; // 0x30

export function normalizeSecretSeed(raw: string): string {
  return raw.trim().replace(/\s+/g, "").toUpperCase();
}

/** Lightweight shape check before CRC validation. */
export function looksLikeSecretSeed(raw: string): boolean {
  return /^S[A-Z2-7]{55}$/.test(normalizeSecretSeed(raw));
}

export function isValidSecretSeed(raw: string): boolean {
  const s = normalizeSecretSeed(raw);
  if (!/^S[A-Z2-7]{55}$/.test(s)) return false;
  try {
    const decoded = base32Decode(s);
    if (decoded.length !== 35) return false;
    if (decoded[0] !== VERSION_SEED) return false;
    const payload = decoded.subarray(0, 33);
    const expected = crc16xmodem(payload);
    const actual = decoded[33]! | (decoded[34]! << 8);
    return actual === expected;
  } catch {
    return false;
  }
}

/** True when `raw` is a checksum-valid ed25519 account id (G…, 56 chars). */
export function isValidAccountId(raw: string): boolean {
  const s = raw.trim().replace(/\s+/g, "").toUpperCase();
  if (!/^G[A-Z2-7]{55}$/.test(s)) return false;
  try {
    const decoded = base32Decode(s);
    if (decoded.length !== 35) return false;
    if (decoded[0] !== VERSION_ACCOUNT) return false;
    const payload = decoded.subarray(0, 33);
    const expected = crc16xmodem(payload);
    const actual = decoded[33]! | (decoded[34]! << 8);
    return actual === expected;
  } catch {
    return false;
  }
}

/** Encode a 32-byte ed25519 public key as a Stellar account id (G…). */
export function encodeAccountId(publicKey: Uint8Array): string {
  if (publicKey.length !== 32) {
    throw new Error("account public key must be 32 bytes");
  }
  const payload = new Uint8Array(33);
  payload[0] = VERSION_ACCOUNT;
  payload.set(publicKey, 1);
  const checksum = crc16xmodem(payload);
  const full = new Uint8Array(35);
  full.set(payload, 0);
  full[33] = checksum & 0xff;
  full[34] = (checksum >>> 8) & 0xff;
  return base32Encode(full);
}

/**
 * Raw 32-byte ed25519 seed from a checksum-valid S… strkey.
 * The caller owns the copy and should wipe it after use.
 */
export function secretSeedRaw(raw: string): Uint8Array | null {
  if (!isValidSecretSeed(raw)) return null;
  try {
    const decoded = base32Decode(normalizeSecretSeed(raw));
    if (decoded.length !== 35) return null;
    return decoded.slice(1, 33);
  } catch {
    return null;
  }
}

/** Encode a 32-byte ed25519 seed as a Stellar secret (S…, 56 chars). */
export function encodeSecretSeed(raw: Uint8Array): string {
  if (raw.length !== 32) throw new Error("secret seed must be 32 bytes");
  const payload = new Uint8Array(33);
  payload[0] = VERSION_SEED;
  payload.set(raw, 1);
  const checksum = crc16xmodem(payload);
  const full = new Uint8Array(35);
  full.set(payload, 0);
  full[33] = checksum & 0xff;
  full[34] = (checksum >>> 8) & 0xff;
  return base32Encode(full);
}

/** Generate a Stellar-compatible secret seed (S…, 56 chars). */
export async function generateSecretSeed(): Promise<string> {
  const Crypto = await import("expo-crypto");
  const seed = await Crypto.getRandomBytesAsync(32);
  return encodeSecretSeed(seed);
}

function crc16xmodem(bytes: Uint8Array): number {
  let crc = 0x0000;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i]! << 8;
    for (let bit = 0; bit < 8; bit++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xffff;
      else crc = (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i]!;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 0x1f];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32[(value << (5 - bits)) & 0x1f];
  }
  return out;
}

function base32Decode(s: string): Uint8Array {
  const clean = s.replace(/=+$/g, "").toUpperCase();
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32.indexOf(clean[i]!);
    if (idx < 0) throw new Error("invalid base32");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}
