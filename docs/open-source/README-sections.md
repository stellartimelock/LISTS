# README sections (DRAFT for a future public README; no license is chosen yet)

Paste these into `README.md` when the repo is about to go public. The "License" section stays a placeholder until Isaac picks one. Do not add a `LICENSE` file before that.

---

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
- If you publish your own fork, change the application id and the signing key. The StellarTimeLock id and key are not part of the open-source grant.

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
- By contributing you agree your work is released under the project license (to be filled in).

## Security

Report security problems privately to <CONTACT EMAIL> instead of opening a public issue.

## License

<TO BE DECIDED BY THE OWNER. Add the chosen license name and a link to LICENSE here.>
