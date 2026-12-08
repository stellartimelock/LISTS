// Expo config plugin: optional Google Play upload signing for `bundleRelease`.
//
// Nothing here creates, stores or ships a key. The generated android/app/build.gradle gets a
// `playUpload` signing config only when all four values are set, from environment variables or
// from ~/.gradle/gradle.properties (outside the repo):
//   STL_UPLOAD_STORE_FILE, STL_UPLOAD_KEY_ALIAS, STL_UPLOAD_STORE_PASSWORD, STL_UPLOAD_KEY_PASSWORD
// When they are not set, the build behaves exactly as before (Expo's default release signing).
// -Pandroid.injected.signing.* (the sideload / FlipSend build) still overrides either way.
const { withAppBuildGradle } = require("@expo/config-plugins");

const MARK = "// withPlayUploadSigning";

const SIGNING_BLOCK = `
        ${MARK}
        def stlUploadFile = System.getenv("STL_UPLOAD_STORE_FILE") ?: findProperty("STL_UPLOAD_STORE_FILE")
        def stlUploadAlias = System.getenv("STL_UPLOAD_KEY_ALIAS") ?: findProperty("STL_UPLOAD_KEY_ALIAS")
        def stlUploadStorePass = System.getenv("STL_UPLOAD_STORE_PASSWORD") ?: findProperty("STL_UPLOAD_STORE_PASSWORD")
        def stlUploadKeyPass = System.getenv("STL_UPLOAD_KEY_PASSWORD") ?: findProperty("STL_UPLOAD_KEY_PASSWORD")
        if (stlUploadFile && stlUploadAlias && stlUploadStorePass && stlUploadKeyPass) {
            playUpload {
                storeFile file(stlUploadFile)
                storePassword stlUploadStorePass
                keyAlias stlUploadAlias
                keyPassword stlUploadKeyPass
            }
        }
`;

module.exports = function withPlayUploadSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes(MARK)) return cfg;
    if (!/signingConfigs\s*\{/.test(src)) {
      throw new Error("withPlayUploadSigning: signingConfigs block not found");
    }
    src = src.replace(/signingConfigs\s*\{/, (m) => `${m}${SIGNING_BLOCK}`);
    const release = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
    if (!release.test(src)) {
      throw new Error("withPlayUploadSigning: release signingConfig line not found");
    }
    src = src.replace(
      release,
      "$1signingConfig signingConfigs.findByName('playUpload') ?: signingConfigs.debug",
    );
    cfg.modResults.contents = src;
    return cfg;
  });
};
