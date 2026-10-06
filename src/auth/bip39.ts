// BIP-39 mnemonic → Stellar secret seed derivation.
// Uses the Web Crypto API (crypto.subtle) available in Hermes / RN 0.86+.
// Path: m/44'/148'/0' (SLIP-0010 for ed25519, Stellar BIP-44 coin type).

const enc = new TextEncoder();

/** Copy a Uint8Array into a plain ArrayBuffer (never SharedArrayBuffer). */
function toAB(arr: Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(arr.byteLength);
  new Uint8Array(ab).set(arr);
  return ab;
}

async function hmacSha512(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    toAB(key),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, toAB(data));
  return new Uint8Array(sig);
}

async function pbkdf2HmacSha512(
  password: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  dkLen: number,
): Promise<Uint8Array> {
  // RFC 2898 §6.2 — only block 1 needed for dkLen ≤ 64.
  const blockIdx = new Uint8Array(4);
  blockIdx[3] = 1;
  const saltBlock = new Uint8Array(salt.length + 4);
  saltBlock.set(salt);
  saltBlock.set(blockIdx, salt.length);

  let u = await hmacSha512(password, saltBlock);
  const t = u.slice();
  for (let iter = 1; iter < iterations; iter++) {
    u = await hmacSha512(password, u);
    for (let i = 0; i < t.length; i++) t[i]! ^= u[i]!;
  }
  return t.slice(0, dkLen);
}

/** Derive a 64-byte BIP-39 seed from a mnemonic sentence (words joined by spaces). */
export async function mnemonicToSeed(
  mnemonic: string,
  passphrase = "",
): Promise<Uint8Array> {
  const passwordBytes = enc.encode(mnemonic.normalize("NFKD"));
  const saltBytes = enc.encode(("mnemonic" + passphrase).normalize("NFKD"));
  return pbkdf2HmacSha512(passwordBytes, saltBytes, 2048, 64);
}

function ser32(index: number): Uint8Array {
  const b = new Uint8Array(4);
  b[0] = (index >>> 24) & 0xff;
  b[1] = (index >>> 16) & 0xff;
  b[2] = (index >>> 8) & 0xff;
  b[3] = index & 0xff;
  return b;
}

interface SlipNode {
  key: Uint8Array;  // 32-byte private key
  chain: Uint8Array; // 32-byte chain code
}

async function slip10Master(seed: Uint8Array): Promise<SlipNode> {
  const I = await hmacSha512(enc.encode("ed25519 seed"), seed);
  return { key: I.slice(0, 32), chain: I.slice(32, 64) };
}

async function slip10Derive(node: SlipNode, index: number): Promise<SlipNode> {
  // Hardened child (0x80000000 | index)
  const idx = (index | 0x80000000) >>> 0;
  const data = new Uint8Array(37);
  data[0] = 0x00;
  data.set(node.key, 1);
  data.set(ser32(idx), 33);
  const I = await hmacSha512(node.chain, data);
  return { key: I.slice(0, 32), chain: I.slice(32, 64) };
}

// Inline strkey for ed25519 secret seed (mirrors stellar-secret.ts, avoids circular deps).
const VERSION_SEED = (18 << 3) & 0xff; // 0x90
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function crc16xmodem(bytes: Uint8Array): number {
  let crc = 0x0000;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i]! << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function base32Encode(bytes: Uint8Array): string {
  let bits = 0, value = 0, out = "";
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i]!;
    bits += 8;
    while (bits >= 5) { out += BASE32[(value >>> (bits - 5)) & 0x1f]; bits -= 5; }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 0x1f];
  return out;
}

function rawKeyToStrkey(rawKey: Uint8Array): string {
  const payload = new Uint8Array(33);
  payload[0] = VERSION_SEED;
  payload.set(rawKey, 1);
  const ck = crc16xmodem(payload);
  const full = new Uint8Array(35);
  full.set(payload, 0);
  full[33] = ck & 0xff;
  full[34] = (ck >>> 8) & 0xff;
  return base32Encode(full);
}

/**
 * Convert a BIP-39 mnemonic (12 or 24 space-separated words) to a Stellar
 * secret seed (S…, 56 chars) using SLIP-0010 path m/44'/148'/0'.
 */
export async function mnemonicToStellarSeed(mnemonic: string): Promise<string> {
  const words = mnemonic.trim().split(/\s+/);
  if (words.length !== 12 && words.length !== 24) {
    throw new Error(`Recovery phrase must be 12 or 24 words (got ${words.length}).`);
  }
  const seed = await mnemonicToSeed(words.join(" "));
  let node = await slip10Master(seed);
  node = await slip10Derive(node, 44);   // 44'
  node = await slip10Derive(node, 148);  // 148'
  node = await slip10Derive(node, 0);    // 0'
  return rawKeyToStrkey(node.key);
}
