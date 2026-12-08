// Ed25519 public key from a 32-byte seed (RFC 8032). Pure BigInt, no dependencies.
// SHA-512 is injected so tests run in Node and the app uses expo-crypto.
// Used once at sign-in to turn the seed into the public G key. The seed is not kept.

export type Sha512 = (data: Uint8Array) => Promise<Uint8Array> | Uint8Array;

const P = (1n << 255n) - 19n;

function mod(a: bigint): bigint {
  const r = a % P;
  return r >= 0n ? r : r + P;
}

function pow(base: bigint, exp: bigint): bigint {
  let result = 1n;
  let b = mod(base);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = mod(result * b);
    b = mod(b * b);
    e >>= 1n;
  }
  return result;
}

function inv(a: bigint): bigint {
  return pow(a, P - 2n);
}

const D = mod(-121665n * inv(121666n));
const D2 = mod(2n * D);
const SQRT_M1 = pow(2n, (P - 1n) / 4n);

type Point = { x: bigint; y: bigint; z: bigint; t: bigint };

function recoverX(y: bigint): bigint {
  const y2 = mod(y * y);
  const x2 = mod((y2 - 1n) * inv(D * y2 + 1n));
  let x = pow(x2, (P + 3n) / 8n);
  if (mod(x * x - x2) !== 0n) x = mod(x * SQRT_M1);
  if (x & 1n) x = P - x; // the base point has an even x
  return x;
}

const GY = mod(4n * inv(5n));
const GX = recoverX(GY);
const BASE: Point = { x: GX, y: GY, z: 1n, t: mod(GX * GY) };
const ZERO: Point = { x: 0n, y: 1n, z: 1n, t: 0n };

function add(p: Point, q: Point): Point {
  const a = mod((p.y - p.x) * (q.y - q.x));
  const b = mod((p.y + p.x) * (q.y + q.x));
  const c = mod(p.t * D2 * q.t);
  const d = mod(2n * p.z * q.z);
  const e = b - a;
  const f = d - c;
  const g = d + c;
  const h = b + a;
  return { x: mod(e * f), y: mod(g * h), t: mod(e * h), z: mod(f * g) };
}

function scalarMul(k: bigint, point: Point): Point {
  let result = ZERO;
  let addend = point;
  let n = k;
  while (n > 0n) {
    if (n & 1n) result = add(result, addend);
    addend = add(addend, addend);
    n >>= 1n;
  }
  return result;
}

function bytesToBigIntLE(bytes: Uint8Array): bigint {
  let out = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) out = (out << 8n) | BigInt(bytes[i]!);
  return out;
}

/** 32-byte ed25519 public key for a 32-byte seed. */
export async function ed25519PublicKey(seed: Uint8Array, sha512: Sha512): Promise<Uint8Array> {
  if (seed.length !== 32) throw new Error("ed25519 seed must be 32 bytes");
  const h = await sha512(seed);
  const a = new Uint8Array(h.subarray(0, 32));
  a[0]! &= 248;
  a[31]! &= 127;
  a[31]! |= 64;
  const point = scalarMul(bytesToBigIntLE(a), BASE);
  a.fill(0);
  const zi = inv(point.z);
  const x = mod(point.x * zi);
  const y = mod(point.y * zi);
  const out = new Uint8Array(32);
  let v = y;
  for (let i = 0; i < 32; i++) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  if (x & 1n) out[31]! |= 0x80;
  return out;
}
