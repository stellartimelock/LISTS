# Mega List — Master Reference

Read this before doing anything in this repo. Update it in the same PR when a decision changes. Cross-app context: STL_CORE/MASTER_ALL.md.

## Identity
- Repo: stellartimelock/LISTS
- Display name: Mega List
- Package: com.stellartimelock.lists
- Current version: 1.1.3 (versionCode 5, iOS buildNumber 5)
- Developer byline: `Mega List by StellarTimeLock` (`Branding.BYLINE`). Shown in Settings About and save-setup (login-adjacent). Label only.
- Stack: Expo / React Native
- Signing: shared existing keystore with sibling apps. Never generate a new keystore. Never change the package id.
- Isaac renamed this app Tasks → Lists → Mega List. Do not create a TODO or TASKS repo.

## Domain
- Temporary public URL (only): https://megalist.stellartimelock.com
- Isaac skipped a .app pick. Do not buy a domain. Do not recommend or claim any .app as ours.
- Site files live in `website/` (static HTML/CSS) on main.
- Cloudflare Pages project: `mega-list-web`. Interim URL (live): https://mega-list-web.pages.dev/
- Custom domain https://megalist.stellartimelock.com pending: Spaceship CNAME `megalist` → `mega-list-web.pages.dev` (stellartimelock.com NS is Spaceship, not Cloudflare). Accounts owns that wiring.
- Do NOT use megalist.app. That is a third-party German site (online since August 2025) and is not ours. Do not put it in the app, site, store listings, or docs as a Mega List URL.
- Package stays `com.stellartimelock.lists`. Display name stays Mega List. Version stays 1.1.3 unless the change is more than docs/site.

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

## Save
- Writes go through the shared STL_CORE SaveFolder pattern (`src/save/folder.ts` in this repo).
- Isaac picks the save location. The app creates the `OS` parent if it is missing.
- General save root: `OS/<AppName>/<file type>`.
- This app writes `OS/Lists/lists/Lists.json`.
- Format: `stellar-lists`. Envelope is `{ format, v, writtenAt, entries }`. List documents live under `stl_lists_v1`.
- The folder URI is the only path kept in app-private storage (`stl_save_folder_uri`).
- Overwrite protection: write a `.tmp` and verify it, then write the live file and verify. Confirm before empty or much smaller writes.
- No device-bound encryption. Plain JSON.

## Seed
- Seed stays in memory only. Biometrics may cache only the derived key, never the seed.
- No device-bound encryption.
- The seed comes from the StellarTimeLock wallet `PICK_KEY` (`com.stellartimelock`, action `com.stellartimelock.wallet.action.PICK_KEY`).
- New users can **Create a new key** (generates random S… seed, must acknowledge backup) or **I already have a seed** (type S… or enter 12/24-word BIP-39 recovery phrase).
- Login is never skippable. The gate requires both folder and seed in session.
- Save-setup is a two-step wizard: Step 1 = folder, Step 2 = key. Neither step can be skipped.
- Settings screen (accessible via gear icon on home): change save folder, re-enter/replace seed, app version, developer byline.

## Reset
- A reset requires typing `RESET`.

## Standing rules
- Dark theme only (Deep Space). Body text about 20sp / 28 line-height.
- No paid APIs, no API keys, no Google Maps.
- Never change the package id. Never generate a new keystore.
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
- Boot: folder ready AND seed in session → lists, else save-setup.
- Save setup: two-step wizard — Step 1 pick folder, Step 2 enter key (never skippable). Byline at the bottom of each step.
- Lists: kind chips (emoji + color), list cards, editor for the open list, settings gear. Quiet `numbers` chip (“Numbers”) is a running total, not casino chrome.
- Settings: change folder, re-enter seed, other apps by dev, app version, “Mega List by StellarTimeLock” byline, sign-out.

## Phone install
Phone installs go through FlipSend. Do not ask Isaac to sideload.

## PC build
When it is time, and only when that PC is free: on `DESKTOP-DEQ5CA9` run `bash /mnt/c/Users/isaac/pc-build/build-apk.sh LISTS`. Output lands in `C:\Users\isaac\pcjobs\apks\all\`. Do not start a build unless Isaac asked for one.

## Agents
- Cloud agents must use model grok-4.6. Do not launch with the saved default.
- When a requested draft is ready and local checks pass, squash-merge it. Do not wait for an approval card.
- GitHub Actions often does not start because of an account spending limit. That is not a code failure.
- Local verify in this repo: `npm test` then `npx tsc --noEmit`.
