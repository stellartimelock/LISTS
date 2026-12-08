// 1.2.2 stay-signed-in checks. No Android needed.
// Proves: the seed is asked once, a second launch goes straight to Home, and no seed
// (or raw key) string ever reaches storage or logs.
import assert from "node:assert/strict";
import { createHash, createPublicKey, createPrivateKey, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

import { ed25519PublicKey, type Sha512 } from "./auth/ed25519";
import { decideGate } from "./auth/gate-rules";
import {
  SESSION_STORE_KEY,
  isSignedIn,
  resetSessionMemory,
  restoreSession,
  shortAccountId,
  signInWithRawKey,
  signInWithSeed,
  signOutSession,
  signedInKey,
  type SessionPort,
} from "./auth/session-store";
import { bytesToBase64 } from "./auth/keystore-unlock";
import { encodeAccountId, encodeSecretSeed, isValidAccountId } from "./auth/stellar-secret";

const sha512: Sha512 = (data) => new Uint8Array(createHash("sha512").update(data).digest());
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");

export async function runSessionTests(): Promise<void> {
  // ed25519: RFC 8032 vectors, then Node's own ed25519 as an independent check.
  const rfc1 = Buffer.from("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60", "hex");
  assert.equal(hex(await ed25519PublicKey(rfc1, sha512)), "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a");
  const rfc2 = Buffer.from("4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb", "hex");
  assert.equal(hex(await ed25519PublicKey(rfc2, sha512)), "3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c");
  for (let i = 0; i < 5; i++) {
    const seed = new Uint8Array(randomBytes(32));
    const der = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), Buffer.from(seed)]);
    const spki = createPublicKey(createPrivateKey({ key: der, format: "der", type: "pkcs8" })).export({ format: "der", type: "spki" });
    assert.equal(hex(await ed25519PublicKey(seed, sha512)), Buffer.from(spki).subarray(-32).toString("hex"));
  }
  console.log("ed25519 public key ok");

  // A recording port: every key and value written is kept so the test can inspect it.
  const files = new Map<string, string>();
  const writes: { key: string; value: string }[] = [];
  const port: SessionPort = {
    async get(key) {
      return files.get(key) ?? null;
    },
    async set(key, value) {
      writes.push({ key, value });
      files.set(key, value);
    },
    async remove(key) {
      files.delete(key);
    },
  };

  const RAW = Uint8Array.from({ length: 32 }, (_, i) => 200 - i);
  const SEED = encodeSecretSeed(RAW);
  const G = encodeAccountId(await ed25519PublicKey(RAW, sha512));
  assert.equal(isValidAccountId(G), true);

  // Capture anything logged while signing in.
  const logged: string[] = [];
  const real = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  const capture = (...args: unknown[]) => logged.push(args.map(String).join(" "));

  // Launch 1: nothing saved, so the seed prompt (save-setup) is shown.
  resetSessionMemory();
  assert.equal(await restoreSession(port), false);
  assert.equal(decideGate({ saveReady: true, relocateOffer: false, signedIn: isSignedIn() }), "/save-setup");

  console.log = capture; console.info = capture; console.warn = capture; console.error = capture;
  try {
    const record = await signInWithSeed(SEED, port, sha512);
    assert.equal(record.g, G);
  } finally {
    console.log = real.log; console.info = real.info; console.warn = real.warn; console.error = real.error;
  }
  assert.equal(isSignedIn(), true);
  assert.equal(signedInKey(), G);

  // Launch 2 (process restarted: memory gone, secure store kept): straight to Home.
  resetSessionMemory();
  assert.equal(isSignedIn(), false);
  assert.equal(await restoreSession(port), true);
  assert.equal(signedInKey(), G);
  assert.equal(decideGate({ saveReady: true, relocateOffer: false, signedIn: isSignedIn() }), "/(app)");
  // Launch 3, same again, and a folder relocate offer still comes first.
  resetSessionMemory();
  assert.equal(await restoreSession(port), true);
  assert.equal(decideGate({ saveReady: true, relocateOffer: true, signedIn: true }), "/save-setup");
  assert.equal(decideGate({ saveReady: false, relocateOffer: false, signedIn: true }), "/save-setup");

  // Storage: one key, one small record, and no seed or raw key in any form.
  assert.equal(writes.length, 1);
  assert.equal(writes[0]!.key, SESSION_STORE_KEY);
  assert.deepEqual(Object.keys(JSON.parse(writes[0]!.value) as object).sort(), ["at", "g", "v"]);
  const everything = [...writes.map((w) => w.key + "\n" + w.value), ...logged].join("\n");
  const forms = [SEED, SEED.toLowerCase(), hex(RAW), bytesToBase64(RAW), bytesToBase64(RAW).replace(/=+$/, "")];
  for (const form of forms) assert.equal(everything.includes(form), false, `leaked: ${form.slice(0, 6)}…`);
  assert.equal(/S[A-Z2-7]{55}/.test(everything), false);
  assert.equal(logged.length, 0);
  console.log("second launch skips the seed prompt ok");

  // The older fingerprint wrap can be adopted once without a seed string.
  files.clear(); writes.length = 0; resetSessionMemory();
  const adopted = await signInWithRawKey(RAW, port, sha512);
  assert.equal(adopted.g, G);
  assert.equal(writes.every((w) => !w.value.includes(hex(RAW)) && !w.value.includes(bytesToBase64(RAW))), true);

  // A bad seed signs nothing in.
  files.clear(); writes.length = 0; resetSessionMemory();
  await assert.rejects(() => signInWithSeed("SNOTASEED", port, sha512));
  assert.equal(writes.length, 0);
  assert.equal(isSignedIn(), false);

  // A damaged record means signed out, not a crash.
  files.set(SESSION_STORE_KEY, "{not json");
  assert.equal(await restoreSession(port), false);
  files.set(SESSION_STORE_KEY, JSON.stringify({ v: 1, g: "GNOPE", at: "" }));
  assert.equal(await restoreSession(port), false);

  // Sign out wipes the record; the next launch asks for the seed again.
  await signInWithSeed(SEED, port, sha512);
  assert.equal(files.has(SESSION_STORE_KEY), true);
  await signOutSession(port);
  assert.equal(files.size, 0);
  assert.equal(isSignedIn(), false);
  resetSessionMemory();
  assert.equal(await restoreSession(port), false);
  assert.equal(decideGate({ saveReady: true, relocateOffer: false, signedIn: false }), "/save-setup");
  assert.equal(shortAccountId(G), `${G.slice(0, 6)}…${G.slice(-6)}`);

  // Source rules: secure store only, no AsyncStorage for the session, no seed timers.
  const store = readFileSync("src/auth/session-store.ts", "utf8");
  const portSrc = readFileSync("src/auth/session-port.ts", "utf8");
  assert.equal(/AsyncStorage|async-storage/.test(store + portSrc), false);
  assert.match(portSrc, /expo-secure-store/);
  const lifecycle = readFileSync("src/auth/SessionLifecycle.tsx", "utf8");
  assert.equal(lifecycle.includes("/save-setup"), false);
  assert.equal(lifecycle.includes("AppState"), false);
  const setup = readFileSync("app/save-setup.tsx", "utf8");
  const settings = readFileSync("app/settings.tsx", "utf8");
  for (const src of [setup, settings]) {
    assert.equal(src.includes("setSessionSeed"), false);
    assert.equal(src.includes("storeDerivedKey"), false);
    assert.equal(/AsyncStorage\.setItem/.test(src), false);
  }
  assert.match(settings, /signOutSession\(secureSessionPort\)/);
  assert.match(settings, /testID="settings-sign-out"/);
  assert.match(readFileSync("src/auth/gate.ts", "utf8"), /restoreSession\(secureSessionPort\)/);
  console.log("stay signed in ok");
}
