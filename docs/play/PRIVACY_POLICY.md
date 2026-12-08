# Mega List privacy policy (DRAFT, not published)

Effective: <DATE WHEN PUBLISHED>
App: Mega List (`com.stellartimelock.lists`), by StellarTimeLock
Contact: <CONTACT EMAIL, Isaac to choose>

Mega List keeps your lists on your own phone. It has no server, no account system, no ad SDK, no analytics and no crash reporting. We do not collect, receive, sell or share any personal data.

## What the app stores, and where

- **Your lists** (list names, items, checked state, and the optional "why" reason, note and website you type when you check something off). Mega List saves them automatically as plain, unencrypted JSON files (`Lists.os` and a `Lists.os.bak` copy) in a folder you pick on your device, by default `StellarTimeLock backups/Lists`. Older versions saved under `OS/Lists`; Mega List only reads those files, it never changes or deletes them. Anything else with access to that folder (for example a file-sync app you chose to point at it) can read these files.
- **Your save folder choice** (a folder location, not its contents) and small display settings (such as the font and the selected list filter), in the app's private storage.
- **Your public Stellar key** (the G... address) and the time you signed in, in Android's hardware-backed secure storage, so you only enter your key once per install. This is a public identifier. It is never sent anywhere.

## What the app never stores

- Your secret seed or recovery phrase is kept only in memory while you sign in, then dropped. It is never written to storage, files, logs or your saved lists. If you choose "Create a new key", the app shows the new seed once so you can write it down; it does not keep it.
- Nothing is written to cloud backup (`allowBackup` is off).

## Clipboard, other apps and autofill

- If you tap **Paste from clipboard** in the key screen, the app reads the clipboard once to fill the key field and then clears the clipboard.
- If you tap **From StellarTimeLock**, the StellarTimeLock wallet app (if installed) hands your key to Mega List directly on your device. Nothing leaves the phone.
- The key field uses Android autofill hints. If you use a password manager, it may offer to save what you type there. That is between you and your password manager.

## Network

Mega List does not connect to the internet and does not request the internet permission. Tapping the StellarTimeLock wallet button or link opens the Google Play Store app (or your browser), which is then governed by Google's privacy policy. Mega List sends nothing when you tap it.

## Ads

Mega List contains one house ad: a small StellarTimeLock wallet button on Home and List detail. It is not an ad network. It loads nothing, tracks nothing and sends nothing; tapping it only opens the wallet's Google Play page.

## Permissions

- Biometric (fingerprint) permission: only used to unlock a key stored by older versions (1.1.x). New installs never ask for it.
- Vibrate: for button feedback.
- Network state and wake lock: normal permissions added by system libraries; the app makes no network connections.
- A StellarTimeLock wallet permission (`com.stellartimelock.wallet.permission.PICK_KEY`): only to ask the wallet app for your key when you tap "From StellarTimeLock".

No camera, microphone, contacts, location, or broad storage access. Folder access is through Android's system folder picker for the one folder you choose.

## Your choices

- Delete your lists by deleting the files in your save folder.
- **Sign out** (Settings) deletes the stored public key and session.
- Uninstalling the app removes everything it stores privately.

## Children

Mega List is a general-purpose list app and is not directed to children under 13.

## Changes

If this policy changes, the new version will be posted at the same address with a new effective date.

## Open source

The source code is published at <REPO URL, only after Isaac makes the repo public> so you can check these statements.
