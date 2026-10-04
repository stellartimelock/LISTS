// XLM Vault — custom app entry.
//
// `package.json`'s `"main"` points here instead of directly at
// `expo-router/entry`. The reason is that we MUST install Node-shim
// globals (`Buffer`, `process`) BEFORE expo-router begins evaluating
// modules. expo-router lazily reaches into the file-routed screens, some
// of which transitively import `@stellar/stellar-sdk` (and therefore
// `crypto`, `stream`, `assert`, etc.). On the Hermes engine those Node
// built-ins don't exist until our polyfill bootstrap runs.
//
// AppRegistry.registerComponent('main', ...) MUST run during synchronous
// bundle evaluation. Persisted appearance is applied after mount in
// AppearanceProvider — never block registration on AsyncStorage.

import "./src/polyfills/global";

require("expo-router/entry");
