// Expo config plugin: persistable save folder, keystore unlock, stable seed autofill,
// and root back that backgrounds the task instead of finishing it.
const fs = require("fs");
const path = require("path");
const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withMainActivity,
  withMainApplication,
} = require("@expo/config-plugins");

const TEMPLATE_PKG = "com.stellartimelock.stellaros";
const FILES = ["SessionKeepModule.kt", "SessionKeepPackage.kt"];

function appPackage(config) {
  const pkg = config.android && config.android.package;
  if (!pkg) throw new Error("withSessionKeep: android.package is required");
  return pkg;
}

function withSources(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const pkg = appPackage(cfg);
      const root = cfg.modRequest.platformProjectRoot;
      const javaDir = path.join(root, "app/src/main/java", ...pkg.split("."), "session");
      fs.mkdirSync(javaDir, { recursive: true });
      for (const file of FILES) {
        const text = fs
          .readFileSync(path.join(__dirname, "session-keep", file), "utf8")
          .split(TEMPLATE_PKG)
          .join(pkg);
        fs.writeFileSync(path.join(javaDir, file), text);
      }
      const valuesDir = path.join(root, "app/src/main/res/values");
      fs.mkdirSync(valuesDir, { recursive: true });
      const idsPath = path.join(valuesDir, "ids.xml");
      let ids = fs.existsSync(idsPath)
        ? fs.readFileSync(idsPath, "utf8")
        : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
      if (!ids.includes("megalist_seed_field")) {
        ids = ids.replace(
          "</resources>",
          '    <item name="megalist_seed_field" type="id"/>\n</resources>',
        );
        fs.writeFileSync(idsPath, ids);
      }
      return cfg;
    },
  ]);
}

function withPackage(config) {
  return withMainApplication(config, (cfg) => {
    const pkg = appPackage(cfg);
    let src = cfg.modResults.contents;
    const registration = `add(${pkg}.session.SessionKeepPackage())`;
    if (!src.includes(registration)) {
      const anchor = "PackageList(this).packages.apply {";
      if (!src.includes(anchor)) {
        throw new Error("withSessionKeep: could not find PackageList anchor");
      }
      src = src.replace(anchor, `${anchor}\n          ${registration}`);
    }
    cfg.modResults.contents = src;
    return cfg;
  });
}

const KOTLIN_BACK = `override fun invokeDefaultOnBackPressed() {
    // Root back backgrounds the task. Finishing drops the in-memory unlock
    // on Android 12+ (this phone is SDK 36).
    if (moveTaskToBack(true)) {
      return
    }
    super.invokeDefaultOnBackPressed()
  }`;

const JAVA_BACK = `  @Override
  public void invokeDefaultOnBackPressed() {
    if (moveTaskToBack(true)) {
      return;
    }
    super.invokeDefaultOnBackPressed();
  }`;

function replaceBalanced(src, startMarker, replacement) {
  const start = src.indexOf(startMarker);
  if (start < 0) return null;
  const brace = src.indexOf("{", start);
  if (brace < 0) return null;
  let depth = 0;
  for (let i = brace; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return src.slice(0, start) + replacement + src.slice(i + 1);
    }
  }
  return null;
}

function withRootBack(config) {
  return withMainActivity(config, (cfg) => {
    let src = cfg.modResults.contents;
    const isJava = cfg.modResults.language === "java";
    if (isJava) {
      const next = replaceBalanced(src, "public void invokeDefaultOnBackPressed(", JAVA_BACK.trimEnd());
      src = next ?? src.replace(/\n}\s*$/, `\n${JAVA_BACK}\n}\n`);
    } else {
      const next = replaceBalanced(src, "override fun invokeDefaultOnBackPressed(", KOTLIN_BACK);
      src = next ?? src.replace(/\n}\s*$/, `\n  ${KOTLIN_BACK}\n}\n`);
    }
    if (!src.includes("moveTaskToBack(true)")) {
      throw new Error("withSessionKeep: root back was not patched to moveTaskToBack");
    }
    cfg.modResults.contents = src;
    return cfg;
  });
}

function withBiometric(config) {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const perms = manifest["uses-permission"] ?? [];
    const name = "android.permission.USE_BIOMETRIC";
    if (!perms.some((p) => p.$ && p.$["android:name"] === name)) {
      perms.push({ $: { "android:name": name } });
    }
    manifest["uses-permission"] = perms;
    return cfg;
  });
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (!src.includes("androidx.biometric:biometric")) {
      src = src.replace(
        /dependencies\s*\{/,
        'dependencies {\n    implementation "androidx.biometric:biometric:1.1.0"',
      );
    }
    cfg.modResults.contents = src;
    return cfg;
  });
}

module.exports = function withSessionKeep(config) {
  return withBiometric(withRootBack(withPackage(withSources(config))));
};
