# Third-party licenses (draft, generated 2026-12-08 for 1.2.3)

Generated with `license-checker-rseidelsohn --production` over `npm ci` of `package-lock.json` (574 packages incl. transitive build tooling), plus manual checks. Re-generate before every release.

## Summary

| License | Packages |
|---|---|
| MIT | 504 |
| ISC | 24 |
| Apache-2.0 | 13 |
| BSD-3-Clause | 8 |
| BlueOak-1.0.0 | 6 |
| BSD-2-Clause | 4 |
| MPL-2.0 | 3 |
| Unlicense | 2 |
| 0BSD | 2 |
| (MIT OR CC0-1.0) | 2 |
| MIT AND Apache-2.0 | 1 |
| Python-2.0 | 1 |
| CC-BY-4.0 | 1 |
| (MIT OR Apache-2.0) | 1 |
| UNLICENSED | 1 |
| (BSD-3-Clause OR GPL-2.0) | 1 |

## Direct dependencies

| Package | Version | License |
|---|---|---|
| @expo/vector-icons | 15.1.1 | MIT |
| @react-native-async-storage/async-storage | 2.2.0 | MIT |
| @react-native-community/datetimepicker | 9.2.1 | MIT |
| @react-navigation/native | 7.5.0 | MIT |
| @react-navigation/native-stack | 7.20.0 | MIT |
| @types/react | 19.1.17 | MIT |
| decode-uri-component | 0.5.0 | MIT |
| expo | 57.0.26 | MIT |
| expo-asset | 57.0.18 | MIT |
| expo-audio | 57.0.5 | MIT |
| expo-build-properties | 57.0.22 | MIT |
| expo-clipboard | 57.0.2 | MIT |
| expo-constants | 57.0.20 | MIT |
| expo-crypto | 57.0.3 | MIT |
| expo-document-picker | 57.0.3 | MIT |
| expo-file-system | 57.0.7 | MIT |
| expo-font | 57.0.4 | MIT |
| expo-image-picker | 57.0.20 | MIT |
| expo-linking | 57.0.11 | MIT |
| expo-router | 57.0.24 | MIT |
| expo-secure-store | 57.0.4 | MIT |
| expo-splash-screen | 57.0.9 | MIT |
| expo-status-bar | 57.0.1 | MIT |
| expo-system-ui | 57.0.4 | MIT |
| fast-text-encoding | 1.0.6 | Apache-2.0 |
| react | 19.3.0 | MIT |
| react-native | 0.86.3 | MIT |
| react-native-gesture-handler | 2.32.0 | MIT |
| react-native-get-random-values | 1.11.0 | MIT |
| react-native-keyboard-controller | 1.21.9 | MIT |
| react-native-reanimated | 4.5.0 | MIT |
| react-native-safe-area-context | 5.7.0 | MIT |
| react-native-screens | 4.26.2 | MIT |
| react-native-url-polyfill | 3.0.0 | MIT |
| react-native-worklets | 0.10.0 | MIT |
| tsx | (dev only, not in production tree) | see package |
| typescript | 5.9.3 | Apache-2.0 |

## Flags

- `lightningcss*` (MPL-2.0): build tooling pulled in by Expo/Metro, not shipped in the APK/AAB. MPL-2.0 is file-level copyleft; compatible with MIT/Apache-2.0 projects and GPL-3.0 (MPL-2.0 section 3.3).
- `node-forge` ((BSD-3-Clause OR GPL-2.0)): build tooling (Expo CLI), not shipped. Take the BSD-3-Clause option.
- `@expo-google-fonts/material-symbols` (MIT AND Apache-2.0) and the `@expo/vector-icons` font files: 20 icon fonts end up in the APK (`res/raw/*.ttf`), but only Feather (MIT) is used by the app. The unused ones include FontAwesome (SIL OFL 1.1 / CC BY 4.0 icons), Zocial, Fontisto, Foundation, Octicons, MaterialCommunityIcons (Apache-2.0/OFL) and others. Either list them in the in-app/third-party notices or stop bundling the unused fonts.
- `caniuse-lite` (CC-BY-4.0) and `argparse` (Python-2.0): build tooling only.
- `vendor/decode-uri-component` (MIT, (c) Sam Verschueren): vendored in-repo with its `license` file kept. Keep it.
- `lists@1.2.3` UNLICENSED: this app itself. `package.json` has `"private": true` and no `license` field; it needs one after Isaac decides.
- Native code in the APK (React Native, Hermes, Reanimated, Worklets, Gesture Handler, Screens, Fresco, folly, boost, AndroidX): MIT, BSD, Apache-2.0 and the Boost license. None is GPL/AGPL/LGPL.
- Brand assets (icon, space backgrounds in `assets/`, `website/`): authored in-house; the license choice should say whether they are covered or reserved (name and logo as trademarks).

## All production packages

| Package | License |
|---|---|
| @babel/code-frame@7.29.7 | MIT |
| @babel/compat-data@7.29.7 | MIT |
| @babel/core@7.29.7 | MIT |
| @babel/generator@7.29.8 | MIT |
| @babel/helper-annotate-as-pure@7.29.7 | MIT |
| @babel/helper-compilation-targets@7.29.7 | MIT |
| @babel/helper-create-class-features-plugin@7.29.7 | MIT |
| @babel/helper-create-regexp-features-plugin@7.29.7 | MIT |
| @babel/helper-define-polyfill-provider@0.6.8 | MIT |
| @babel/helper-globals@7.29.7 | MIT |
| @babel/helper-member-expression-to-functions@7.29.7 | MIT |
| @babel/helper-module-imports@7.29.7 | MIT |
| @babel/helper-module-transforms@7.29.7 | MIT |
| @babel/helper-optimise-call-expression@7.29.7 | MIT |
| @babel/helper-plugin-utils@7.29.7 | MIT |
| @babel/helper-remap-async-to-generator@7.29.7 | MIT |
| @babel/helper-replace-supers@7.29.7 | MIT |
| @babel/helper-skip-transparent-expression-wrappers@7.29.7 | MIT |
| @babel/helper-string-parser@7.29.7 | MIT |
| @babel/helper-validator-identifier@7.29.7 | MIT |
| @babel/helper-validator-option@7.29.7 | MIT |
| @babel/helper-wrap-function@7.29.7 | MIT |
| @babel/helpers@7.29.7 | MIT |
| @babel/parser@7.29.9 | MIT |
| @babel/plugin-proposal-decorators@7.29.7 | MIT |
| @babel/plugin-proposal-export-default-from@7.29.7 | MIT |
| @babel/plugin-syntax-decorators@7.29.7 | MIT |
| @babel/plugin-syntax-dynamic-import@7.8.3 | MIT |
| @babel/plugin-syntax-export-default-from@7.29.7 | MIT |
| @babel/plugin-syntax-flow@7.29.7 | MIT |
| @babel/plugin-syntax-jsx@7.29.7 | MIT |
| @babel/plugin-syntax-nullish-coalescing-operator@7.8.3 | MIT |
| @babel/plugin-syntax-optional-chaining@7.8.3 | MIT |
| @babel/plugin-syntax-typescript@7.29.7 | MIT |
| @babel/plugin-transform-arrow-functions@7.29.7 | MIT |
| @babel/plugin-transform-async-generator-functions@7.29.7 | MIT |
| @babel/plugin-transform-async-to-generator@7.29.7 | MIT |
| @babel/plugin-transform-block-scoping@7.29.7 | MIT |
| @babel/plugin-transform-class-properties@7.29.7 | MIT |
| @babel/plugin-transform-class-static-block@7.29.7 | MIT |
| @babel/plugin-transform-classes@7.29.7 | MIT |
| @babel/plugin-transform-destructuring@7.29.7 | MIT |
| @babel/plugin-transform-export-namespace-from@7.29.7 | MIT |
| @babel/plugin-transform-flow-strip-types@7.29.7 | MIT |
| @babel/plugin-transform-for-of@7.29.7 | MIT |
| @babel/plugin-transform-logical-assignment-operators@7.29.7 | MIT |
| @babel/plugin-transform-modules-commonjs@7.29.7 | MIT |
| @babel/plugin-transform-named-capturing-groups-regex@7.29.7 | MIT |
| @babel/plugin-transform-nullish-coalescing-operator@7.29.7 | MIT |
| @babel/plugin-transform-object-rest-spread@7.29.7 | MIT |
| @babel/plugin-transform-optional-catch-binding@7.29.7 | MIT |
| @babel/plugin-transform-optional-chaining@7.29.7 | MIT |
| @babel/plugin-transform-parameters@7.29.7 | MIT |
| @babel/plugin-transform-private-methods@7.29.7 | MIT |
| @babel/plugin-transform-private-property-in-object@7.29.7 | MIT |
| @babel/plugin-transform-react-display-name@7.29.7 | MIT |
| @babel/plugin-transform-react-jsx-development@7.29.7 | MIT |
| @babel/plugin-transform-react-jsx-self@7.29.7 | MIT |
| @babel/plugin-transform-react-jsx-source@7.29.7 | MIT |
| @babel/plugin-transform-react-jsx@7.29.7 | MIT |
| @babel/plugin-transform-react-pure-annotations@7.29.7 | MIT |
| @babel/plugin-transform-regenerator@7.29.8 | MIT |
| @babel/plugin-transform-runtime@7.29.7 | MIT |
| @babel/plugin-transform-shorthand-properties@7.29.7 | MIT |
| @babel/plugin-transform-template-literals@7.29.7 | MIT |
| @babel/plugin-transform-typescript@7.29.9 | MIT |
| @babel/plugin-transform-unicode-regex@7.29.7 | MIT |
| @babel/preset-typescript@7.29.7 | MIT |
| @babel/runtime@7.29.7 | MIT |
| @babel/template@7.29.7 | MIT |
| @babel/traverse@7.29.8 | MIT |
| @babel/types@7.29.8 | MIT |
| @egjs/hammerjs@2.0.17 | MIT |
| @expo-google-fonts/material-symbols@0.4.48 | MIT AND Apache-2.0 |
| @expo/cli@57.0.27 | MIT |
| @expo/code-signing-certificates@0.0.6 | MIT |
| @expo/config-plugins@57.0.9 | MIT |
| @expo/config-types@57.0.2 | MIT |
| @expo/config@57.0.9 | MIT |
| @expo/devcert@1.2.2 | MIT |
| @expo/devtools@57.0.1 | MIT |
| @expo/dom-webview@57.0.1 | MIT |
| @expo/env@2.4.3 | MIT |
| @expo/expo-modules-macros-plugin@0.6.1 | MIT |
| @expo/fingerprint@0.20.13 | MIT |
| @expo/image-utils@0.11.5 | MIT |
| @expo/inline-modules@0.1.7 | MIT |
| @expo/json-file@11.0.1 | MIT |
| @expo/local-build-cache-provider@57.0.8 | MIT |
| @expo/log-box@57.0.4 | MIT |
| @expo/metro-config@57.0.12 | MIT |
| @expo/metro-file-map@57.0.3 | MIT |
| @expo/metro-runtime@57.0.16 | MIT |
| @expo/metro@56.0.2 | MIT |
| @expo/osascript@2.7.1 | MIT |
| @expo/package-manager@1.13.1 | MIT |
| @expo/plist@0.8.1 | MIT |
| @expo/prebuild-config@57.0.16 | MIT |
| @expo/require-utils@57.0.5 | MIT |
| @expo/router-server@57.0.11 | MIT |
| @expo/schema-utils@57.0.2 | MIT |
| @expo/sdk-runtime-versions@1.0.1 | MIT |
| @expo/spawn-async@1.8.0 | MIT |
| @expo/sudo-prompt@9.3.2 | MIT |
| @expo/ui@57.0.21 | MIT |
| @expo/vector-icons@15.1.1 | MIT |
| @expo/ws-tunnel@2.0.1 | MIT |
| @expo/xcpretty@4.4.6 | MIT |
| @isaacs/ttlcache@1.4.1 | ISC |
| @jest/schemas@29.6.3 | MIT |
| @jest/types@29.6.3 | MIT |
| @jridgewell/gen-mapping@0.3.13 | MIT |
| @jridgewell/remapping@2.3.5 | MIT |
| @jridgewell/resolve-uri@3.1.2 | MIT |
| @jridgewell/source-map@0.3.11 | MIT |
| @jridgewell/sourcemap-codec@1.6.0 | MIT |
| @jridgewell/trace-mapping@0.3.31 | MIT |
| @radix-ui/primitive@1.1.7 | MIT |
| @radix-ui/react-collection@1.1.15 | MIT |
| @radix-ui/react-compose-refs@1.1.5 | MIT |
| @radix-ui/react-context@1.2.2 | MIT |
| @radix-ui/react-dialog@1.1.23 | MIT |
| @radix-ui/react-direction@1.1.4 | MIT |
| @radix-ui/react-dismissable-layer@1.1.19 | MIT |
| @radix-ui/react-focus-guards@1.1.6 | MIT |
| @radix-ui/react-focus-scope@1.1.16 | MIT |
| @radix-ui/react-id@1.1.4 | MIT |
| @radix-ui/react-portal@1.1.17 | MIT |
| @radix-ui/react-presence@1.1.10 | MIT |
| @radix-ui/react-primitive@2.1.10 | MIT |
| @radix-ui/react-roving-focus@1.1.19 | MIT |
| @radix-ui/react-slot@1.3.3 | MIT |
| @radix-ui/react-tabs@1.1.21 | MIT |
| @radix-ui/react-use-callback-ref@1.1.4 | MIT |
| @radix-ui/react-use-controllable-state@1.2.6 | MIT |
| @radix-ui/react-use-effect-event@0.0.5 | MIT |
| @radix-ui/react-use-is-hydrated@0.1.3 | MIT |
| @radix-ui/react-use-layout-effect@1.1.4 | MIT |
| @react-native-async-storage/async-storage@2.2.0 | MIT |
| @react-native-community/datetimepicker@9.2.1 | MIT |
| @react-native-masked-view/masked-view@0.3.2 | MIT |
| @react-native/assets-registry@0.86.3 | MIT |
| @react-native/babel-plugin-codegen@0.86.3 | MIT |
| @react-native/babel-preset@0.86.3 | MIT |
| @react-native/codegen@0.86.3 | MIT |
| @react-native/community-cli-plugin@0.86.3 | MIT |
| @react-native/debugger-frontend@0.86.3 | BSD-3-Clause |
| @react-native/debugger-shell@0.86.3 | MIT |
| @react-native/dev-middleware@0.86.3 | MIT |
| @react-native/gradle-plugin@0.86.3 | MIT |
| @react-native/js-polyfills@0.86.3 | MIT |
| @react-native/metro-babel-transformer@0.86.3 | MIT |
| @react-native/metro-config@0.86.3 | MIT |
| @react-native/normalize-colors@0.86.3 | MIT |
| @react-native/virtualized-lists@0.86.3 | MIT |
| @react-navigation/core@7.23.0 | MIT |
| @react-navigation/elements@2.9.44 | MIT |
| @react-navigation/native-stack@7.20.0 | MIT |
| @react-navigation/native@7.5.0 | MIT |
| @react-navigation/routers@7.6.4 | MIT |
| @sinclair/typebox@0.27.12 | MIT |
| @types/hammerjs@2.0.46 | MIT |
| @types/istanbul-lib-coverage@2.0.6 | MIT |
| @types/istanbul-lib-report@3.0.3 | MIT |
| @types/istanbul-reports@3.0.4 | MIT |
| @types/node@26.6.4 | MIT |
| @types/react-test-renderer@19.3.0 | MIT |
| @types/react@19.1.17 | MIT |
| @types/yargs-parser@21.0.3 | MIT |
| @types/yargs@17.0.35 | MIT |
| @ungap/structured-clone@1.4.0 | ISC |
| @xmldom/xmldom@0.8.15 | MIT |
| @xmldom/xmldom@0.9.12 | MIT |
| abort-controller@3.0.0 | MIT |
| accepts@1.3.8 | MIT |
| accepts@2.0.0 | MIT |
| acorn@8.18.0 | MIT |
| agent-base@7.1.4 | MIT |
| agent-cli-detector@0.1.7 | MIT |
| anser@1.4.10 | MIT |
| ansi-escapes@4.3.2 | MIT |
| ansi-regex@4.1.1 | MIT |
| ansi-regex@5.0.1 | MIT |
| ansi-styles@3.2.1 | MIT |
| ansi-styles@4.3.0 | MIT |
| ansi-styles@5.2.0 | MIT |
| arg@5.0.2 | MIT |
| argparse@2.0.1 | Python-2.0 |
| aria-hidden@1.2.6 | MIT |
| asap@2.0.6 | MIT |
| babel-plugin-polyfill-corejs2@0.4.17 | MIT |
| babel-plugin-polyfill-corejs3@0.13.0 | MIT |
| babel-plugin-polyfill-regenerator@0.6.8 | MIT |
| babel-plugin-react-compiler@1.0.0 | MIT |
| babel-plugin-react-native-web@0.21.3 | MIT |
| babel-plugin-syntax-hermes-parser@0.36.0 | MIT |
| babel-plugin-syntax-hermes-parser@0.36.1 | MIT |
| babel-plugin-transform-flow-enums@0.0.2 | MIT |
| babel-preset-expo@57.0.13 | MIT |
| balanced-match@4.0.4 | MIT |
| base64-js@1.5.1 | MIT |
| baseline-browser-mapping@2.11.27 | Apache-2.0 |
| big-integer@1.6.52 | Unlicense |
| bplist-creator@0.1.0 | MIT |
| bplist-parser@0.3.1 | MIT |
| bplist-parser@0.3.2 | MIT |
| brace-expansion@5.0.12 | MIT |
| braces@3.0.3 | MIT |
| browserslist@4.29.3 | MIT |
| bser@2.1.1 | Apache-2.0 |
| buffer-from@1.1.2 | MIT |
| buffer@5.7.1 | MIT |
| bytes@3.1.2 | MIT |
| camelcase@6.3.0 | MIT |
| caniuse-lite@1.0.30001814 | CC-BY-4.0 |
| chalk@2.4.2 | MIT |
| chalk@4.1.2 | MIT |
| chrome-launcher@0.15.2 | Apache-2.0 |
| chromium-edge-launcher@0.3.0 | Apache-2.0 |
| ci-info@2.0.0 | MIT |
| ci-info@3.9.0 | MIT |
| cli-cursor@2.1.0 | MIT |
| cli-spinners@2.9.2 | MIT |
| client-only@0.0.1 | MIT |
| cliui@8.0.1 | ISC |
| clone@1.0.4 | MIT |
| color-convert@1.9.3 | MIT |
| color-convert@2.0.1 | MIT |
| color-name@1.1.3 | MIT |
| color-name@1.1.4 | MIT |
| color-string@1.9.1 | MIT |
| color@4.2.3 | MIT |
| commander@12.1.0 | MIT |
| commander@2.20.3 | MIT |
| commander@7.2.0 | MIT |
| compressible@2.0.18 | MIT |
| compression@1.8.2 | MIT |
| connect@3.7.0 | MIT |
| content-type@2.1.0 | MIT |
| convert-source-map@2.0.0 | MIT |
| core-js-compat@3.50.0 | MIT |
| cross-spawn@7.0.6 | MIT |
| csstype@3.2.3 | MIT |
| debug@2.6.9 | MIT |
| debug@3.2.7 | MIT |
| debug@4.4.3 | MIT |
| decode-uri-component@0.5.0 | MIT |
| deepmerge@4.3.1 | MIT |
| defaults@1.0.4 | MIT |
| depd@2.0.0 | MIT |
| destroy@1.2.0 | MIT |
| detect-libc@2.1.2 | Apache-2.0 |
| detect-node-es@1.1.0 | MIT |
| dnssd-advertise@1.1.6 | MIT |
| ee-first@1.1.1 | MIT |
| electron-to-chromium@1.5.444 | ISC |
| emoji-regex@8.0.0 | MIT |
| encodeurl@1.0.2 | MIT |
| encodeurl@2.0.0 | MIT |
| error-stack-parser@2.1.4 | MIT |
| es-errors@1.3.0 | MIT |
| escalade@3.2.0 | MIT |
| escape-html@1.0.3 | MIT |
| escape-string-regexp@1.0.5 | MIT |
| escape-string-regexp@4.0.0 | MIT |
| etag@1.8.1 | MIT |
| event-target-shim@5.0.1 | MIT |
| expo-asset@57.0.18 | MIT |
| expo-audio@57.0.5 | MIT |
| expo-build-properties@57.0.22 | MIT |
| expo-clipboard@57.0.2 | MIT |
| expo-constants@57.0.20 | MIT |
| expo-crypto@57.0.3 | MIT |
| expo-document-picker@57.0.3 | MIT |
| expo-file-system@57.0.7 | MIT |
| expo-font@57.0.4 | MIT |
| expo-glass-effect@57.0.4 | MIT |
| expo-image-loader@57.0.1 | MIT |
| expo-image-picker@57.0.20 | MIT |
| expo-keep-awake@57.0.2 | MIT |
| expo-linking@57.0.11 | MIT |
| expo-modules-autolinking@57.0.13 | MIT |
| expo-modules-core@57.0.20 | MIT |
| expo-modules-jsi@57.1.1 | MIT |
| expo-router@57.0.24 | MIT |
| expo-secure-store@57.0.4 | MIT |
| expo-server@57.0.3 | MIT |
| expo-splash-screen@57.0.9 | MIT |
| expo-status-bar@57.0.1 | MIT |
| expo-symbols@57.0.3 | MIT |
| expo-system-ui@57.0.4 | MIT |
| expo@57.0.26 | MIT |
| exponential-backoff@3.1.3 | Apache-2.0 |
| fast-base64-decode@1.0.0 | MIT |
| fast-deep-equal@3.1.3 | MIT |
| fast-text-encoding@1.0.6 | Apache-2.0 |
| fb-dotslash@0.5.8 | (MIT OR Apache-2.0) |
| fb-watchman@2.0.2 | Apache-2.0 |
| fdir@6.5.0 | MIT |
| fetch-nodeshim@0.4.10 | MIT |
| fill-range@7.1.1 | MIT |
| filter-obj@1.1.0 | MIT |
| finalhandler@1.1.2 | MIT |
| flow-enums-runtime@0.0.6 | MIT |
| fontfaceobserver@2.3.0 | BSD-2-Clause |
| fresh@0.5.2 | MIT |
| function-bind@1.1.2 | MIT |
| gensync@1.0.0-beta.2 | MIT |
| get-caller-file@2.0.5 | ISC |
| get-nonce@1.0.1 | MIT |
| getenv@2.0.0 | MIT |
| glob@13.0.6 | BlueOak-1.0.0 |
| graceful-fs@4.2.11 | ISC |
| has-flag@3.0.0 | MIT |
| has-flag@4.0.0 | MIT |
| hasown@2.0.4 | MIT |
| hermes-compiler@250829098.0.17 | MIT |
| hermes-estree@0.35.0 | MIT |
| hermes-estree@0.36.0 | MIT |
| hermes-estree@0.36.1 | MIT |
| hermes-parser@0.35.0 | MIT |
| hermes-parser@0.36.0 | MIT |
| hermes-parser@0.36.1 | MIT |
| hoist-non-react-statics@3.3.2 | BSD-3-Clause |
| hosted-git-info@7.0.2 | ISC |
| http-errors@2.0.1 | MIT |
| https-proxy-agent@7.0.6 | MIT |
| ieee754@1.2.1 | BSD-3-Clause |
| ignore@5.3.2 | MIT |
| inherits@2.0.4 | ISC |
| invariant@2.2.4 | MIT |
| is-arrayish@0.3.4 | MIT |
| is-core-module@2.17.0 | MIT |
| is-docker@2.2.1 | MIT |
| is-fullwidth-code-point@3.0.0 | MIT |
| is-number@7.0.0 | MIT |
| is-plain-obj@2.1.0 | MIT |
| is-wsl@2.2.0 | MIT |
| isexe@2.0.0 | ISC |
| jest-get-type@29.6.3 | MIT |
| jest-util@29.7.0 | MIT |
| jest-validate@29.7.0 | MIT |
| jest-worker@29.7.0 | MIT |
| jimp-compact@0.16.1 | MIT |
| js-tokens@4.0.0 | MIT |
| js-yaml@4.3.2 | MIT |
| jsc-safe-url@0.2.4 | 0BSD |
| jsesc@3.1.0 | MIT |
| json5@2.2.3 | MIT |
| kleur@3.0.3 | MIT |
| lan-network@0.2.1 | MIT |
| leven@3.1.0 | MIT |
| lighthouse-logger@1.4.2 | Apache-2.0 |
| lightningcss-linux-x64-gnu@1.33.0 | MPL-2.0 |
| lightningcss-linux-x64-musl@1.33.0 | MPL-2.0 |
| lightningcss@1.33.0 | MPL-2.0 |
| lists@1.2.3 | UNLICENSED |
| lodash.debounce@4.0.8 | MIT |
| lodash.throttle@4.1.1 | MIT |
| log-symbols@2.2.0 | MIT |
| loose-envify@1.4.0 | MIT |
| lru-cache@10.4.3 | ISC |
| lru-cache@11.5.3 | BlueOak-1.0.0 |
| lru-cache@5.1.1 | ISC |
| makeerror@1.0.12 | BSD-3-Clause |
| marky@1.3.0 | Apache-2.0 |
| memoize-one@5.2.1 | MIT |
| merge-options@3.0.4 | MIT |
| merge-stream@2.0.0 | MIT |
| metro-babel-transformer@0.84.5 | MIT |
| metro-babel-transformer@0.84.6 | MIT |
| metro-cache-key@0.84.5 | MIT |
| metro-cache-key@0.84.6 | MIT |
| metro-cache@0.84.5 | MIT |
| metro-cache@0.84.6 | MIT |
| metro-config@0.84.5 | MIT |
| metro-config@0.84.6 | MIT |
| metro-core@0.84.5 | MIT |
| metro-core@0.84.6 | MIT |
| metro-file-map@0.84.5 | MIT |
| metro-file-map@0.84.6 | MIT |
| metro-minify-terser@0.84.5 | MIT |
| metro-minify-terser@0.84.6 | MIT |
| metro-resolver@0.84.5 | MIT |
| metro-resolver@0.84.6 | MIT |
| metro-runtime@0.84.5 | MIT |
| metro-runtime@0.84.6 | MIT |
| metro-source-map@0.84.5 | MIT |
| metro-source-map@0.84.6 | MIT |
| metro-symbolicate@0.84.5 | MIT |
| metro-symbolicate@0.84.6 | MIT |
| metro-transform-plugins@0.84.5 | MIT |
| metro-transform-plugins@0.84.6 | MIT |
| metro-transform-worker@0.84.5 | MIT |
| metro-transform-worker@0.84.6 | MIT |
| metro@0.84.5 | MIT |
| metro@0.84.6 | MIT |
| micromatch@4.0.8 | MIT |
| mime-db@1.52.0 | MIT |
| mime-db@1.54.0 | MIT |
| mime-types@2.1.35 | MIT |
| mime-types@3.0.2 | MIT |
| mime@1.6.0 | MIT |
| mimic-fn@1.2.0 | MIT |
| minimatch@10.2.6 | BlueOak-1.0.0 |
| minipass@7.1.3 | BlueOak-1.0.0 |
| mkdirp@1.0.4 | MIT |
| ms@2.0.0 | MIT |
| ms@2.1.3 | MIT |
| multitars@1.0.2 | MIT |
| nanoid@3.3.19 | MIT |
| negotiator@0.6.3 | MIT |
| negotiator@0.6.4 | MIT |
| negotiator@1.1.0 | MIT |
| node-forge@1.4.0 | (BSD-3-Clause OR GPL-2.0) |
| node-int64@0.4.0 | MIT |
| node-releases@2.0.57 | MIT |
| npm-package-arg@11.0.3 | ISC |
| nullthrows@1.1.1 | MIT |
| ob1@0.84.5 | MIT |
| ob1@0.84.6 | MIT |
| on-finished@2.3.0 | MIT |
| on-finished@2.4.1 | MIT |
| on-headers@1.1.0 | MIT |
| onetime@2.0.1 | MIT |
| open@7.4.2 | MIT |
| ora@3.4.0 | MIT |
| parse-png@2.1.0 | MIT |
| parseurl@1.3.3 | MIT |
| path-key@3.1.1 | MIT |
| path-parse@1.0.7 | MIT |
| path-scurry@2.0.2 | BlueOak-1.0.0 |
| picocolors@1.1.1 | ISC |
| picomatch@2.3.2 | MIT |
| picomatch@4.0.7 | MIT |
| plist@3.1.1 | MIT |
| pngjs@3.4.0 | MIT |
| postcss@8.5.28 | MIT |
| pretty-format@29.7.0 | MIT |
| proc-log@4.2.0 | ISC |
| progress@2.0.3 | MIT |
| promise@8.3.0 | MIT |
| prompts@2.4.2 | MIT |
| punycode@2.3.1 | MIT |
| query-string@7.1.3 | MIT |
| range-parser@1.2.1 | MIT |
| react-devtools-core@6.1.5 | MIT |
| react-dom@19.3.0 | MIT |
| react-fast-compare@3.2.2 | MIT |
| react-freeze@1.0.4 | MIT |
| react-is@16.13.1 | MIT |
| react-is@18.3.1 | MIT |
| react-is@19.3.0 | MIT |
| react-native-drawer-layout@4.2.11 | MIT |
| react-native-gesture-handler@2.32.0 | MIT |
| react-native-get-random-values@1.11.0 | MIT |
| react-native-is-edge-to-edge@1.3.1 | MIT |
| react-native-keyboard-controller@1.21.9 | MIT |
| react-native-reanimated@4.5.0 | MIT |
| react-native-safe-area-context@5.7.0 | MIT |
| react-native-screens@4.26.2 | MIT |
| react-native-url-polyfill@3.0.0 | MIT |
| react-native-worklets@0.10.0 | MIT |
| react-native@0.86.3 | MIT |
| react-refresh@0.14.2 | MIT |
| react-remove-scroll-bar@2.3.8 | MIT |
| react-remove-scroll@2.7.2 | MIT |
| react-style-singleton@2.2.3 | MIT |
| react@19.3.0 | MIT |
| regenerate-unicode-properties@10.3.0 | MIT |
| regenerate@1.5.0 | MIT |
| regenerator-runtime@0.13.11 | MIT |
| regexpu-core@6.5.2 | MIT |
| regjsgen@0.8.0 | MIT |
| regjsparser@0.13.3 | BSD-2-Clause |
| require-directory@2.1.1 | MIT |
| resolve-from@5.0.0 | MIT |
| resolve-workspace-root@2.0.1 | MIT |
| resolve@1.22.12 | MIT |
| restore-cursor@2.0.0 | MIT |
| safe-buffer@5.2.1 | MIT |
| sandbox-cli-detector@0.2.0 | MIT |
| sax@1.6.1 | BlueOak-1.0.0 |
| scheduler@0.27.0 | MIT |
| scheduler@0.28.0 | MIT |
| semver@6.3.1 | ISC |
| semver@7.8.5 | ISC |
| send@0.19.2 | MIT |
| serialize-error@2.1.0 | MIT |
| serve-static@1.16.3 | MIT |
| server-only@0.0.1 | MIT |
| setprototypeof@1.2.0 | ISC |
| sf-symbols-typescript@2.2.0 | MIT |
| shallowequal@1.1.0 | MIT |
| shebang-command@2.0.0 | MIT |
| shebang-regex@3.0.0 | MIT |
| shell-quote@1.12.0 | MIT |
| signal-exit@3.0.7 | ISC |
| simple-plist@1.3.1 | MIT |
| simple-swizzle@0.2.4 | MIT |
| sisteransi@1.0.5 | MIT |
| slugify@1.6.9 | MIT |
| source-map-js@1.2.2 | BSD-3-Clause |
| source-map-support@0.5.21 | MIT |
| source-map@0.5.7 | BSD-3-Clause |
| source-map@0.6.1 | BSD-3-Clause |
| split-on-first@1.1.0 | MIT |
| stackframe@1.3.4 | MIT |
| stacktrace-parser@0.1.11 | MIT |
| standard-navigation@0.0.5 | MIT |
| standard-navigation@0.0.8 | MIT |
| statuses@1.5.0 | MIT |
| statuses@2.0.2 | MIT |
| stream-buffers@2.2.0 | Unlicense |
| strict-uri-encode@2.0.0 | MIT |
| string-width@4.2.3 | MIT |
| strip-ansi@5.2.0 | MIT |
| strip-ansi@6.0.1 | MIT |
| structured-headers@0.4.1 | MIT |
| supports-color@5.5.0 | MIT |
| supports-color@7.2.0 | MIT |
| supports-color@8.1.1 | MIT |
| supports-hyperlinks@2.3.0 | MIT |
| supports-preserve-symlinks-flag@1.0.0 | MIT |
| terminal-link@2.1.1 | MIT |
| terser@5.51.2 | BSD-2-Clause |
| throat@5.0.0 | MIT |
| tinyglobby@0.2.17 | MIT |
| tmpl@1.0.5 | BSD-3-Clause |
| to-regex-range@5.0.1 | MIT |
| toidentifier@1.0.1 | MIT |
| toqr@0.1.1 | MIT |
| tslib@2.8.1 | 0BSD |
| type-fest@0.21.3 | (MIT OR CC0-1.0) |
| type-fest@0.7.1 | (MIT OR CC0-1.0) |
| typescript@5.9.3 | Apache-2.0 |
| undici-types@8.9.0 | MIT |
| unicode-canonical-property-names-ecmascript@2.0.1 | MIT |
| unicode-match-property-ecmascript@2.0.0 | MIT |
| unicode-match-property-value-ecmascript@2.2.1 | MIT |
| unicode-property-aliases-ecmascript@2.2.0 | MIT |
| unpipe@1.0.0 | MIT |
| update-browserslist-db@1.3.3 | MIT |
| use-callback-ref@1.3.3 | MIT |
| use-latest-callback@0.2.6 | MIT |
| use-sidecar@1.1.3 | MIT |
| use-sync-external-store@1.7.0 | MIT |
| utils-merge@1.0.1 | MIT |
| uuid@11.1.1 | MIT |
| validate-npm-package-name@5.0.1 | ISC |
| vary@1.1.2 | MIT |
| vaul@1.1.2 | MIT |
| vlq@1.0.1 | MIT |
| walker@1.0.8 | Apache-2.0 |
| warn-once@0.1.1 | MIT |
| wcwidth@1.0.1 | MIT |
| webidl-conversions@5.0.0 | BSD-2-Clause |
| whatwg-fetch@3.6.20 | MIT |
| whatwg-url-minimum@0.1.2 | MIT |
| whatwg-url-without-unicode@8.0.0-3 | MIT |
| which@2.0.2 | ISC |
| wrap-ansi@7.0.0 | MIT |
| ws@7.5.13 | MIT |
| ws@8.22.0 | MIT |
| xcode@3.0.1 | Apache-2.0 |
| xml2js@0.6.0 | MIT |
| xmlbuilder@11.0.1 | MIT |
| xmlbuilder@15.1.1 | MIT |
| y18n@5.0.8 | ISC |
| yallist@3.1.1 | ISC |
| yaml@2.9.1 | ISC |
| yargs-parser@21.1.1 | ISC |
| yargs@17.7.3 | MIT |
| zod@3.25.76 | MIT |
