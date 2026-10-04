// Expo config plugin: StellarTimeLock wallet key picker (setPackage + startActivityForResult).
const fs = require("fs");
const path = require("path");
const { withDangerousMod, withMainApplication } = require("@expo/config-plugins");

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

module.exports = function withWalletKeyPicker(config) {
  return withPackage(withSources(config));
};
