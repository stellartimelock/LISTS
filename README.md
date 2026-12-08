# Mega List

Several kinds of lists (checklist, shopping, packing, routine, ranked, wishlist, gifts, bucket list, reading/watch, numbered, simple, ideas, numbers). Not only to-dos.

Package: `com.stellartimelock.lists`  
Auto-saves to `StellarTimeLock backups/Lists/`. Older saves under `OS/Lists/lists` are read (copy-only), never moved or deleted.

## Build from source

Mega List is an Expo / React Native app (Android first). The `android/` folder is generated and is not committed.

Requirements
- Node.js 22 and npm
- JDK 17
- Android SDK with platform 36 and build-tools (set `ANDROID_HOME`)
- An Android device or emulator (the app is 64-bit; the stock build is arm64-v8a, add `-PreactNativeArchitectures=x86_64` for an x86_64 emulator)

Steps
1. `git clone https://github.com/stellartimelock/LISTS.git && cd LISTS`
2. `npm ci`
3. `npm test` (unit tests) and `npx tsc --noEmit` (type check)
4. `npx expo prebuild --platform android --no-install` (creates `android/`)
5. Debug run on a connected device or emulator: `npx expo run:android`
6. Release bundle: `cd android && ./gradlew bundleRelease` (AAB) or `./gradlew assembleRelease` (APK)

Signing
- A release build made this way is signed with Expo's default debug key. That is fine for testing, but Google Play rejects it.
- To sign with your own upload key, set `STL_UPLOAD_STORE_FILE`, `STL_UPLOAD_KEY_ALIAS`, `STL_UPLOAD_STORE_PASSWORD` and `STL_UPLOAD_KEY_PASSWORD` (environment variables, or `~/.gradle/gradle.properties`). When all four are set, the `playUpload` signing config is used for `release`. Never commit a keystore or password.
- If you publish your own fork, change the application id, the app name and the signing key. The StellarTimeLock application id and keys are not part of the license grant.

Project layout
- `app/` Expo Router screens (Home, Settings, save setup)
- `src/lists/` list model, templates, import, legacy merge
- `src/save/` save folder access and backups (Android SAF)
- `src/auth/` key handling (seed in memory only, public key in secure store)
- `plugins/` Expo config plugins and the small Kotlin modules they add
- `website/` the static landing page and privacy page

## Contributing

- Open an issue first for anything bigger than a small fix.
- Fork, branch from `main`, and open a pull request. Keep it small and focused.
- Before you push: `npm test` and `npx tsc --noEmit` must pass (CI runs both).
- Design rules: dark theme, about 20sp body text, layouts that fit narrow phones (360 px wide) with nothing cut off, no new network calls, no analytics, no new permissions without discussion.
- Privacy rule: the secret seed is never written to disk, logs, saves or the clipboard, and tests must keep proving that.
- Update `MASTER.md` when a decision changes.
- By contributing you agree your work is released under the MIT license.

## Security

Report security problems privately with GitHub's "Report a vulnerability" button on the repository's Security tab instead of opening a public issue.

## Ads

Mega List has no ad SDK, tracking or analytics. It shows one house ad: a small "StellarTimeLock wallet" button that opens the wallet's Google Play page. Google Play labels apps with a house ad as "Contains ads".

## License

MIT. See [LICENSE](LICENSE). Third-party notices: [NOTICE](NOTICE) and [docs/open-source/THIRD_PARTY_LICENSES.md](docs/open-source/THIRD_PARTY_LICENSES.md).
