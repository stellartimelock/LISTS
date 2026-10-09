# Mega List — Master Reference

Read this before doing anything in this repo. Update it in the same PR when a decision changes. Cross-app context: STL_CORE/MASTER_ALL.md.

## Identity
- Repo: stellartimelock/LISTS
- Display name: Mega List
- Package: com.stellartimelock.lists
- Current version: 1.1.4 (versionCode 6, iOS buildNumber 6)
- Developer byline: `Mega List by StellarTimeLock` (`Branding.BYLINE`). Shown in Settings About and save-setup (login-adjacent). Label only.
- Stack: Expo / React Native
- Signing: shared house debug keystore with sibling apps. Certificate contains `fac61745`. Never generate a new keystore. Never change the package id. CI refuses any other cert.
- Isaac renamed this app Tasks → Lists → Mega List. Do not create a TODO or TASKS repo.

## Domain
- Temporary public URL (only): https://megalist.stellartimelock.com
- Isaac skipped a .app pick. Do not buy a domain. Do not recommend or claim any .app as ours.
- Site files live in `website/` (static HTML/CSS) on main.
- Cloudflare Pages project: `mega-list-web`. Interim URL (live): https://mega-list-web.pages.dev/
- Custom domain https://megalist.stellartimelock.com pending: Spaceship CNAME `megalist` → `mega-list-web.pages.dev` (stellartimelock.com NS is Spaceship, not Cloudflare). Accounts owns that wiring.
- Do NOT use megalist.app. That is a third-party German site (online since August 2025) and is not ours. Do not put it in the app, site, store listings, or docs as a Mega List URL.
- Package stays `com.stellartimelock.lists`. Display name stays Mega List. Version stays 1.1.4 unless the change is more than docs/site.

## Purpose
Several kinds of lists: checklist, packing, ranked, numbered, simple, and numbers. Not only to-dos.

`numbered` is ordered steps (1. 2. 3.). `numbers` is a quiet signed running-total list. Do not overload `numbered`.

Pulled out of Stellar OS (OS task / checklist notes). As of 4 Oct 2026 Isaac said Stellar OS is obsolete. Do not rebuild Stellar OS, do not chase its build failures, and do not put Mega List back into it.

If the chosen folder still has an old `StellarOS.os` and this app has no lists yet, Home can import those old task notes as checklists. That is leftover import only.

## Decision — hidden numbers mode (1.1.3)
Quiet list kind `numbers` (home chip: “Numbers”, muted steel accent, ∑). Not casino-branded. No chips/dice chrome.

Each line is stored as item text. The whole trimmed line must parse as a signed number (optional `+`/`-`/`−`, optional `$`, US thousands commas like `1,234.50`). Examples: `+12`, `-5`, `$12`, `+$12.50`. Any other line stays as a note and is ignored by the sum.

Running total = sum of parseable lines. Shown live in the editor and quietly on the list card (`Numbers · +24.50`). Format: signed, two decimals only when needed (`+12`, `−5`, `+12.50`).

Persists as `kind: "numbers"` on `UserList` in `stl_lists_v1`. Old lists unchanged. `numbered` is still “steps in order.”

## Decision — folder grant and unlock session (1.1.4)
Isaac on a OnePlus (Android SDK 36) had to pick the save folder and retype the seed every time he left with system back.

Root cause: Android 12+ finishes the root activity on back (Expo's `invokeDefaultOnBackPressed` calls through to finish on API 31+). That drops the JS heap. The folder string in app-private storage was not a persistable SAF grant, and launch never checked `persistedUriPermissions`. The seed lived only in that heap, so a new activity asked for both again. The seed field also had no autofill hints and a new native view id whenever it was opened, so Fortress could not fill it twice.

- Suggested SAF tree: `StellarTimeLock backups/Mega List`. The picker opens there (`EXTRA_INITIAL_URI`).
- On grant, `takePersistableUriPermission` with read and write. Store the URI only after `persistedUriPermissions` lists that read+write grant.
- On launch, trust the stored URI only when that list still covers it. Prompt once when the URI is missing or the grant is gone. If the system cannot be asked, do not prompt.
- Existing trees stay on `OS/Lists/lists/Lists.json`. Reads do not rewrite them. Before a write, copy the current file to `Lists.json.bak` and verify the copy.
- List JSON stays plain. No device-bound encryption of the save.
- Root back calls `moveTaskToBack` and does not finish the activity. The derived key stays for the process lifetime.
- Background lock, chosen in Settings: 15 minutes (default) or until the phone locks. Either one clears the in-memory key only. The keystore wrap remains.
- Cold start unwraps an Android Keystore AES-GCM copy of the 32-byte derived key with biometric or device credential. The plain seed is never stored. Sign-out deletes the wrap.
- Seed field: `importantForAutofill=yes`, hints `password` and `seed`, stable id `megalist_seed_field`. Clearing the field asks autofill again.

## Save
- Writes go through the shared STL_CORE SaveFolder pattern (`src/save/folder.ts` in this repo).
- Isaac picks the save location. The suggested folder is `StellarTimeLock backups/Mega List`. The app creates the `OS` parent under that tree if it is missing.
- This app writes `OS/Lists/lists/Lists.json` inside the chosen tree. Existing saves are read unchanged.
- Format: `stellar-lists`. Envelope is `{ format, v, writtenAt, entries }`. List documents live under `stl_lists_v1`.
- The folder URI is the only path kept in app-private storage (`stl_save_folder_uri`), and only together with a persistable read+write grant.
- Overwrite protection: back up the live file to `Lists.json.bak` and verify it, write a `.tmp` and verify it, then write the live file and verify. Confirm before empty or much smaller writes.
- List documents are plain JSON. The keystore wrap is the derived key only, not the lists.

## Seed
- The plain seed stays in process memory only and is never written to disk.
- Biometrics and the device lock unwrap a Keystore-wrapped derived key. They never receive the seed.
- The seed comes from the StellarTimeLock wallet `PICK_KEY` (`com.stellartimelock`, action `com.stellartimelock.wallet.action.PICK_KEY`).
- New users can **Create a new key** (generates random S… seed, must acknowledge backup) or **I already have a seed** (type S… or enter 12/24-word BIP-39 recovery phrase).
- Login is never skippable. The gate requires a persisted folder and an unlock (in-memory session or keystore).
- Save-setup is a two-step wizard: Step 1 = folder (skipped when the grant is still persisted), Step 2 = key or device unlock. Neither requirement can be skipped.
- Settings: change save folder, re-enter/replace seed, 15-minute background lock or until the phone locks, app version, developer byline.
- Root back moves the task to the background.

## Reset
- A reset requires typing `RESET`.

## Standing rules
- Dark theme only (Deep Space). Body text about 20sp / 28 line-height.
- Compact sizing: screens fill the phone without oversized hero blocks. New controls stay at the existing settings density.
- Saves are suggested under `StellarTimeLock backups/<App>/` (this app: `StellarTimeLock backups/Mega List`).
- No red warning text. Warnings and inline errors use gold or secondary text.
- Signing key is the existing house key (`fac61745`). Never generate a new keystore. Never change the package id.
- No paid APIs, no API keys, no Google Maps.
- Display names drop "Stellar", except StellarTimeLock.
- Do not touch FILES, STELLAR_VAULT, or the other app repos.
- Do not import `src/_preserved`.
- Passwords live in Fortress, not Proton Pass.

## Phone fit
Already on main (pull request 2, squash commit `2c4164ec`). Do not describe this as still to-do.
- Screens fill the device width (`width: "100%"`). No fixed canvas width.
- Kind chips wrap to the phone width instead of scrolling sideways.
- Rank / numbered indexes have room for two digits (`minWidth: 36`).
- The list scrolls above the home indicator and the keyboard.
- Body copy is 20sp / 28 line-height and wraps inside its box (`flexShrink: 1`).

## Screens on main
- Boot: persisted folder grant AND in-memory unlock → lists. Persisted folder without an unlock → save-setup key step (device unlock when a keystore wrap exists). Missing grant → folder step.
- Save setup: two-step wizard — Step 1 pick folder (suggested `StellarTimeLock backups/Mega List`), Step 2 enter key or unlock with the device. Byline at the bottom of each step.
- Lists: kind chips (emoji + color), list cards, editor for the open list, settings gear. Quiet `numbers` chip (“Numbers”) is a running total, not casino chrome. System back on this screen backgrounds the app.
- Settings: change folder, re-enter seed, unlock timeout, other apps by dev, app version, “Mega List by StellarTimeLock” byline, sign-out.

## Phone install
Phone installs go through FlipSend. Do not ask Isaac to sideload.

## PC build
When it is time, and only when that PC is free: on `DESKTOP-DEQ5CA9` run `bash /mnt/c/Users/isaac/pc-build/build-apk.sh LISTS`. Output lands in `C:\Users\isaac\pcjobs\apks\all\`. Do not start a build unless Isaac asked for one.

## Agents
- Cloud agents must use model grok-4.6. Do not launch with the saved default.
- When a requested draft is ready and local checks pass, squash-merge it. Do not wait for an approval card.
- GitHub Actions often does not start because of an account spending limit. That is not a code failure.
- Local verify in this repo: `npm test` then `npx tsc --noEmit`.
