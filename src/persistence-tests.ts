// Folder grant, root-back session, and keystore unlock. No Android required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { encodeSecretSeed, secretSeedRaw } from "./auth/stellar-secret";
import {
  bytesToBase64,
  recordLeaksSeed,
  storeDerivedKey,
  unlockWithStoredKey,
  type KeystorePort,
  type WrappedDerivedKey,
} from "./auth/keystore-unlock";
import {
  SEED_AUTOFILL_HINTS,
  SEED_AUTOFILL_IMPORTANCE,
  SEED_FIELD_NATIVE_ID,
  autofillRequestAfterEdit,
  seedFieldIdentity,
} from "./auth/seed-autofill";
import { clearSessionSeed, getDerivedKey, getSessionSeed, isAuthUnlocked, setSessionSeed } from "./auth/seed-memory";
import {
  DEFAULT_BACKGROUND_TIMEOUT_MS,
  applyForeground,
  applyRootBack,
  parseLockPolicy,
  serializeLockPolicy,
  type SessionSnapshot,
} from "./auth/session-lock";
import { noteBackground, noteForeground, setLockPolicy } from "./auth/session-runtime";
import { planBackupBeforeWrite } from "./save/backup";
import {
  SUGGESTED_SAVE_FOLDER,
  commitPersistedFolder,
  folderPlacement,
  permissionCovers,
  suggestedTreeDocumentUri,
  validateStoredFolder,
  type FolderPermissionStore,
  type PersistedUriPermission,
} from "./save/folder-permission";
import { LISTS_SAVE } from "./lists/save-config";

export async function runPersistenceTests(): Promise<void> {
const RAW = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const SEED = encodeSecretSeed(RAW);

function memoryFolder() {
  let stored: string | null = null;
  let perms: PersistedUriPermission[] = [];
  let failList = false;
  const takes: { uri: string; read: true; write: true }[] = [];
  const store: FolderPermissionStore = {
    async readStoredUri() {
      return stored;
    },
    async writeStoredUri(uri: string) {
      stored = uri;
    },
    async clearStoredUri() {
      stored = null;
    },
    async persistedUriPermissions() {
      if (failList) throw new Error("unchecked");
      return perms.map((perm) => ({ ...perm }));
    },
    async takePersistableUriPermission(uri: string) {
      takes.push({ uri, read: true, write: true });
      perms = perms.filter((perm) => perm.uri !== uri);
      perms.push({ uri, read: true, write: true });
    },
  };
  return {
    store,
    takes,
    setPerms(next: PersistedUriPermission[]) {
      perms = next;
    },
    failList() {
      failList = true;
    },
  };
}

const uri = "content://com.android.externalstorage.documents/tree/primary%3AStellarTimeLock%20backups%2FMega%20List";
const folder = memoryFolder();
await commitPersistedFolder(folder.store, uri);
assert.equal(folder.takes.length, 1);
assert.equal(folder.takes[0]!.read, true);
assert.equal(folder.takes[0]!.write, true);
assert.equal(folder.takes[0]!.uri, uri);

const kept = await validateStoredFolder(folder.store);
assert.equal(kept.needsPrompt, false);
assert.equal(kept.reason, "persisted");
assert.equal(kept.uri, uri);

folder.setPerms([]);
const revoked = await validateStoredFolder(folder.store);
assert.equal(revoked.needsPrompt, true);
assert.equal(revoked.reason, "revoked");
assert.equal(revoked.uri, null);

const missingStore = memoryFolder();
const missing = await validateStoredFolder(missingStore.store);
assert.equal(missing.needsPrompt, true);
assert.equal(missing.reason, "missing");

const unchecked = memoryFolder();
await unchecked.store.writeStoredUri(uri);
unchecked.failList();
const unknown = await validateStoredFolder(unchecked.store);
assert.equal(unknown.needsPrompt, false);
assert.equal(unknown.reason, "unchecked");
assert.equal(unknown.uri, uri);

const readOnly: FolderPermissionStore = {
  async readStoredUri() {
    return null;
  },
  async writeStoredUri() {
    throw new Error("refused to store a read-only grant");
  },
  async clearStoredUri() {},
  async persistedUriPermissions() {
    return [{ uri, read: true, write: false }];
  },
  async takePersistableUriPermission() {},
};
await assert.rejects(() => commitPersistedFolder(readOnly, uri), /Couldn't keep access/);
assert.equal(permissionCovers([{ uri, read: true, write: false }], uri), false);
assert.equal(permissionCovers([{ uri, read: true, write: true }], uri), true);

assert.equal(SUGGESTED_SAVE_FOLDER, "StellarTimeLock backups");
assert.match(suggestedTreeDocumentUri(), /primary%3AStellarTimeLock%20backups$/);
assert.equal(LISTS_SAVE.rootFolder, "");
assert.equal(LISTS_SAVE.appFolder, "Lists");
assert.equal(LISTS_SAVE.fileName, "Lists.os");
assert.equal(folderPlacement("StellarTimeLock backups", "Lists"), "suite");
assert.equal(folderPlacement("StellarTimeLock backups/Lists", "Lists"), "app");
assert.equal(folderPlacement("StellarTimeLock backups/Mega List", "Lists"), "other");
assert.equal(folderPlacement("Documents/Lists", "Lists"), "other");
assert.equal(folderPlacement(null, "Lists"), "other");

const previous = '{"format":"stellar-lists","v":1,"entries":{"stl_lists_v1":[{"title":"Errands"}]}}\n';
const next = '{"format":"stellar-lists","v":1,"entries":{"stl_lists_v1":[{"title":"Errands"},{"title":"Pack"}]}}\n';
const plan = planBackupBeforeWrite(LISTS_SAVE.fileName, previous, next);
assert.equal(plan.backup?.name, "Lists.os.bak");
assert.equal(plan.backup?.body, previous);
assert.equal(plan.nextBody, next);
assert.equal(JSON.parse(previous).entries.stl_lists_v1[0].title, "Errands");
const first = planBackupBeforeWrite(LISTS_SAVE.fileName, null, next);
assert.equal(first.backup, null);
console.log("folder persistence ok");

function session(partial: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    unlocked: true,
    derivedKey: RAW.slice(),
    backgroundedAt: null,
    mode: "timeout",
    timeoutMs: DEFAULT_BACKGROUND_TIMEOUT_MS,
    phoneLockedWhileAway: false,
    ...partial,
  };
}

const backed = applyRootBack(session());
const action: string = backed.action;
assert.equal(action, "moveTaskToBack");
assert.notEqual(action, "finish");
assert.equal(backed.session.unlocked, true);
assert.deepEqual(backed.session.derivedKey, RAW);

const soon = applyForeground(
  { ...session(), backgroundedAt: 1_000 },
  1_000 + DEFAULT_BACKGROUND_TIMEOUT_MS - 1,
);
assert.equal(soon.unlocked, true);
assert.ok(soon.derivedKey);

const expired = applyForeground(
  { ...session(), backgroundedAt: 1_000 },
  1_000 + DEFAULT_BACKGROUND_TIMEOUT_MS,
);
assert.equal(expired.unlocked, false);
assert.equal(expired.derivedKey, null);

const stayed = applyForeground(
  {
    ...session(),
    mode: "until-lock",
    backgroundedAt: 0,
    phoneLockedWhileAway: false,
  },
  2 * 60 * 60 * 1000,
);
assert.equal(stayed.unlocked, true);
assert.ok(stayed.derivedKey);

const phoneLocked = applyForeground(
  { ...session(), mode: "until-lock", backgroundedAt: 0, phoneLockedWhileAway: true },
  5_000,
);
assert.equal(phoneLocked.unlocked, false);
assert.equal(phoneLocked.derivedKey, null);

assert.equal(parseLockPolicy(null), "timeout");
assert.equal(parseLockPolicy("until-lock"), "until-lock");
assert.equal(serializeLockPolicy("until-lock"), "until-lock");
assert.equal(DEFAULT_BACKGROUND_TIMEOUT_MS, 15 * 60 * 1000);

clearSessionSeed();
setSessionSeed(SEED);
assert.equal(isAuthUnlocked(), true);
setLockPolicy("timeout");
noteBackground(10_000);
assert.equal(noteForeground(10_000 + 14 * 60 * 1000, false), true);
assert.equal(isAuthUnlocked(), true);
noteBackground(10_000);
assert.equal(noteForeground(10_000 + 60_000, true), true);
assert.equal(isAuthUnlocked(), true);
setLockPolicy("until-lock");
noteBackground(10_000);
assert.equal(noteForeground(10_500, true), false);
assert.equal(isAuthUnlocked(), false);
assert.equal(getDerivedKey(), null);
console.log("session retention across back ok");

function fakeKeystore(): KeystorePort & { saved: WrappedDerivedKey | null; deleted: number } {
  let saved: WrappedDerivedKey | null = null;
  let key: Uint8Array | null = null;
  let deleted = 0;
  const port: KeystorePort & { saved: WrappedDerivedKey | null; deleted: number } = {
    get saved() {
      return saved;
    },
    get deleted() {
      return deleted;
    },
    async wrap(derived: Uint8Array) {
      const copy = new Uint8Array(derived);
      key = copy;
      const flipped = new Uint8Array(copy.map((b) => b ^ 0x5a));
      saved = { iv: "aXY", ciphertext: bytesToBase64(flipped) };
      return saved;
    },
    async unwrap() {
      return key ? new Uint8Array(key) : null;
    },
    async hasWrap() {
      return saved != null;
    },
    async deleteWrap() {
      saved = null;
      key = null;
      deleted += 1;
    },
  };
  return port;
}

clearSessionSeed();
const ks = fakeKeystore();
assert.equal(await storeDerivedKey(SEED, ks), "stored");
assert.ok(ks.saved);
assert.equal(recordLeaksSeed(ks.saved!, SEED, RAW), false);
assert.equal(JSON.stringify(ks.saved).includes(SEED), false);
const wrappedRaw = secretSeedRaw(SEED);
assert.ok(wrappedRaw);
assert.notEqual(ks.saved!.ciphertext, bytesToBase64(wrappedRaw!));
wrappedRaw!.fill(0);

clearSessionSeed();
assert.equal(isAuthUnlocked(), false);
assert.equal(getSessionSeed(), null);
assert.equal(await unlockWithStoredKey(ks), true);
assert.equal(isAuthUnlocked(), true);
assert.equal(getSessionSeed(), null);
assert.deepEqual(getDerivedKey(), RAW);

const leaking: KeystorePort = {
  async wrap() {
    return { iv: "aXY", ciphertext: SEED };
  },
  async unwrap() {
    return null;
  },
  async hasWrap() {
    return true;
  },
  async deleteWrap() {
    leakingDeleted += 1;
  },
};
let leakingDeleted = 0;
await assert.rejects(() => storeDerivedKey(SEED, leaking));
assert.equal(leakingDeleted, 1);

const cancelled: KeystorePort = {
  async wrap() {
    return null;
  },
  async unwrap() {
    return null;
  },
  async hasWrap() {
    return false;
  },
  async deleteWrap() {},
};
assert.equal(await storeDerivedKey(SEED, cancelled), "skipped");
console.log("keystore unlock ok");

const firstOpen = seedFieldIdentity();
const secondOpen = seedFieldIdentity();
assert.equal(firstOpen.nativeID, SEED_FIELD_NATIVE_ID);
assert.equal(secondOpen.nativeID, firstOpen.nativeID);
assert.equal(SEED_FIELD_NATIVE_ID, "megalist_seed_field");
assert.equal(SEED_AUTOFILL_IMPORTANCE, "yes");
assert.deepEqual(SEED_AUTOFILL_HINTS, ["password", "seed"]);
assert.equal(autofillRequestAfterEdit("SDUMM", ""), "refill");
assert.equal(autofillRequestAfterEdit("", ""), "none");
assert.equal(autofillRequestAfterEdit("SDUMM", "SDUMMX"), "none");
console.log("seed autofill ok");

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
const app = JSON.parse(readFileSync("app.json", "utf8")) as {
  expo: { version: string; android: { versionCode: number }; ios: { buildNumber: string } };
};
const sessionKeep = readFileSync("plugins/session-keep/SessionKeepModule.kt", "utf8");
const sessionPlugin = readFileSync("plugins/withSessionKeep.js", "utf8");
assert.match(sessionKeep, /takePersistableUriPermission\(uri, PERSIST_FLAGS\)/);
assert.match(sessionKeep, /FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION/);
assert.match(sessionKeep, /persistedUriPermissions/);
assert.match(sessionKeep, /moveTaskToBack\(true\)/);
assert.match(sessionKeep, /setAutofillHints\(View.AUTOFILL_HINT_PASSWORD, "seed"\)/);
assert.match(sessionKeep, /megalist_seed_field/);
assert.match(sessionKeep, /AndroidKeyStore/);
assert.equal(sessionKeep.includes("putString(\"seed\""), false);
assert.match(sessionPlugin, /moveTaskToBack\(true\)/);

assert.equal(pkg.version, "1.2.3");
assert.equal(app.expo.version, "1.2.3");
assert.equal(app.expo.android.versionCode, 14);
assert.equal(app.expo.ios.buildNumber, "12");
assert.equal((app.expo as unknown as { android: { package: string } }).android.package, "com.stellartimelock.lists");
assert.match(sessionKeep, /fun shareDocument/);
assert.match(sessionKeep, /Intent\.ACTION_SEND/);
assert.match(sessionKeep, /megalist_derived_wrap_v2/);
assert.match(sessionKeep, /megalist_keystore_wrap_v2/);
assert.match(sessionKeep, /BIOMETRIC_STRONG/);
assert.match(sessionKeep, /ACTION_OPEN_DOCUMENT/);
assert.match(sessionKeep, /EXTRA_INITIAL_URI/);
assert.equal(sessionKeep.includes("DEVICE_CREDENTIAL"), false);
assert.equal(sessionKeep.includes("AUTH_DEVICE_CREDENTIAL"), false);
assert.equal(sessionKeep.includes("megalist_derived_wrap\""), false);
const pickerMod = readFileSync("plugins/wallet-key-picker/WalletKeyPickerModule.kt", "utf8");
assert.match(pickerMod, /putExtra\("requestId", requestId\)/);
assert.match(pickerMod, /UUID\.randomUUID\(\)\.toString\(\)/);
assert.match(pickerMod, /"error"/);
assert.match(pickerMod, /WALLET_APP_ID = "com\.stellartimelock"/);
assert.match(pickerMod, /ACTION = "com\.stellartimelock\.wallet\.action\.PICK_KEY"/);
const pickerPlugin = readFileSync("plugins/withWalletKeyPicker.js", "utf8");
assert.match(pickerPlugin, /com\.stellartimelock\.wallet\.action\.PICK_KEY/);
assert.match(pickerPlugin, /withAndroidManifest/);
console.log("version bump ok");
}
