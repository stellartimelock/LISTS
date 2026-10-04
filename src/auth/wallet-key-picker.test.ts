import assert from "node:assert/strict";
import fs from "node:fs";

import {
  secretFromWalletPickerResult,
  STELLAR_OS_APPLICATION_ID,
  STELLAR_TIMELOCK_PACKAGE,
  takeClipboardText,
  WALLET_PICK_KEY_ACTION,
  WALLET_PICK_KEY_PERMISSION,
} from "./wallet-key-picker";

const SEED = "SADQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQP54X";

async function main() {
  const picked = secretFromWalletPickerResult({
    resultCode: -1,
    extra: {
      requestId: "req-1",
      keyId: "key-1",
      label: "Spending",
      secret: `  ${SEED.toLowerCase()}  `,
    },
  });
  assert.equal(picked, SEED);

  assert.equal(
    secretFromWalletPickerResult({
      resultCode: 0,
      extra: { requestId: "req-1", keyId: "key-1", label: "Spending", secret: SEED },
    }),
    null,
  );
  assert.equal(
    secretFromWalletPickerResult({
      resultCode: -1,
      extra: { requestId: "req-1", keyId: "key-1", label: SEED, secret: "not-a-seed" },
    }),
    null,
  );
  assert.equal(secretFromWalletPickerResult({ resultCode: -1, extra: { secret: "" } }), null);

  let cleared = 0;
  const pasted = await takeClipboardText(
    async () => `  ${SEED}  `,
    async () => {
      cleared += 1;
    },
  );
  assert.equal(pasted, `  ${SEED}  `.trim());
  assert.equal(cleared, 1);

  cleared = 0;
  const empty = await takeClipboardText(
    async () => "   ",
    async () => {
      cleared += 1;
    },
  );
  assert.equal(empty, null);
  assert.equal(cleared, 1);

  assert.equal(STELLAR_TIMELOCK_PACKAGE, "com.stellartimelock");
  assert.notEqual(STELLAR_TIMELOCK_PACKAGE, "com.stellartimelock.wallet");
  assert.equal(WALLET_PICK_KEY_ACTION, "com.stellartimelock.wallet.action.PICK_KEY");
  assert.equal(WALLET_PICK_KEY_PERMISSION, "com.stellartimelock.wallet.permission.PICK_KEY");
  assert.equal(STELLAR_OS_APPLICATION_ID, "com.stellartimelock.stellaros");
  const app = JSON.parse(fs.readFileSync("app.json", "utf8")) as {
    expo: { android: { package: string } };
  };
  assert.equal(app.expo.android.package, STELLAR_OS_APPLICATION_ID);
  const gradle = fs.readFileSync("android/app/build.gradle", "utf8");
  assert.match(gradle, /applicationId 'com\.stellartimelock\.stellaros'/);
  assert.match(gradle, /storeFile file\('debug\.keystore'\)/);
  assert.match(gradle, /keyAlias 'androiddebugkey'/);
  assert.match(gradle, /storePassword 'android'/);
  const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  assert.equal(manifest.includes("stellarvault.permission.PICK_KEY"), false);
  assert.equal(manifest.includes("com.stellartimelock.wallet.permission.PICK_KEY"), true);
  assert.match(manifest, /<package android:name="com\.stellartimelock"\/>/);
  assert.equal(manifest.includes('<package android:name="com.stellartimelock.wallet"/>'), false);
  const picker = fs.readFileSync(
    "android/app/src/main/java/com/stellartimelock/stellaros/wallet/WalletKeyPickerModule.kt",
    "utf8",
  );
  assert.match(picker, /Intent\(ACTION\)\.setPackage\(WALLET_APP_ID\)/);
  assert.match(picker, /WALLET_APP_ID = "com\.stellartimelock"/);

  console.log("wallet-key-picker.test.ts ok");
}

void main();
