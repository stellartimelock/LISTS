// Expo config plugin: StellarTimeLock wallet key picker (setPackage + startActivityForResult).
const fs = require("fs");
const path = require("path");
const { withAndroidManifest, withDangerousMod, withMainApplication } = require("@expo/config-plugins");

const TEMPLATE_PKG = "com.stellartimelock.stellaros";
const FILES = ["WalletKeyPickerModule.kt", "WalletKeyPickerPackage.kt"];

function appPackage(config) {
  const pkg = config.android && config.android.package;
  if (!pkg) throw new Error("withWalletKeyPicker: android.package is required");
  return pkg;
}

function withSources(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const pkg = appPackage(cfg);
      const root = cfg.modRequest.platformProjectRoot;
      const javaDir = path.join(root, "app/src/main/java", ...pkg.split("."), "wallet");
      fs.mkdirSync(javaDir, { recursive: true });
      for (const file of FILES) {
        const text = fs
          .readFileSync(path.join(__dirname, "wallet-key-picker", file), "utf8")
          .split(TEMPLATE_PKG)
          .join(pkg);
        fs.writeFileSync(path.join(javaDir, file), text);
      }
      return cfg;
    },
  ]);
}

function withPackage(config) {
  return withMainApplication(config, (cfg) => {
    const pkg = appPackage(cfg);
    let src = cfg.modResults.contents;
    if (!src.includes("WalletKeyPickerPackage()")) {
      const anchor = "PackageList(this).packages.apply {";
      if (!src.includes(anchor)) {
        throw new Error("withWalletKeyPicker: could not find PackageList anchor");
      }
      src = src.replace(anchor, `${anchor}\n          add(${pkg}.wallet.WalletKeyPickerPackage())`);
    }
    cfg.modResults.contents = src;
    return cfg;
  });
}

const WALLET_PACKAGE = "com.stellartimelock";
const WALLET_PICK_ACTION = "com.stellartimelock.wallet.action.PICK_KEY";

function queryPackages(block) {
  const list = block && block.package;
  return Array.isArray(list) ? list : list ? [list] : [];
}

function queryIntents(block) {
  const list = block && block.intent;
  return Array.isArray(list) ? list : list ? [list] : [];
}

function queryActions(intent) {
  const list = intent && intent.action;
  return Array.isArray(list) ? list : list ? [list] : [];
}

function hasWalletPackage(queries) {
  return queries.some((block) =>
    queryPackages(block).some((pkg) => pkg && pkg.$ && pkg.$["android:name"] === WALLET_PACKAGE),
  );
}

function hasPickKeyIntent(queries) {
  return queries.some((block) =>
    queryIntents(block).some((intent) =>
      queryActions(intent).some((action) => action && action.$ && action.$["android:name"] === WALLET_PICK_ACTION),
    ),
  );
}

function withQueries(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const queries = Array.isArray(manifest.queries)
      ? manifest.queries
      : manifest.queries
        ? [manifest.queries]
        : [];
    if (!hasWalletPackage(queries) || !hasPickKeyIntent(queries)) {
      const target = queries[0] || {};
      if (!hasWalletPackage(queries)) {
        target.package = [...queryPackages(target), { $: { "android:name": WALLET_PACKAGE } }];
      }
      if (!hasPickKeyIntent(queries)) {
        target.intent = [
          ...queryIntents(target),
          { action: [{ $: { "android:name": WALLET_PICK_ACTION } }] },
        ];
      }
      if (!queries.length) queries.push(target);
      else queries[0] = target;
    }
    manifest.queries = queries;
    return cfg;
  });
}

module.exports = function withWalletKeyPicker(config) {
  return withQueries(withPackage(withSources(config)));
};
