# Lists — Master Reference

Read this before doing anything in this repo. Update it in the same PR when a decision changes. Cross-app context: STL_CORE/MASTER_ALL.md.

## Identity
- Repo: stellartimelock/LISTS
- Display name: Lists
- Package: com.stellartimelock.lists
- Current version: 1.0.0 (versionCode 1)
- Stack: Expo / React Native
- Signing: shared existing keystore with sibling apps. Never generate a new keystore. Never change the package id.
- Isaac renamed this app twice (Tasks, then Lists). Do not create a TODO or TASKS repo.

## Purpose
Several kinds of lists: checklist, packing, ranked, numbered, and simple. Not only to-dos.

Pulled out of Stellar OS (OS task / checklist notes). As of 4 Oct 2026 Isaac said Stellar OS is obsolete. Do not rebuild Stellar OS, do not chase its build failures, and do not put Lists back into it.

If the chosen folder still has an old `StellarOS.os` and this app has no lists yet, Home can import those old task notes as checklists. That is leftover import only.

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
- New users must be able to start with **Create a new key** or **I already have a seed**.
- Current save-setup screen: Isaac picks a folder, then can fill a seed with **From StellarTimeLock** or **Paste from clipboard**. The gate only requires a folder.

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
- Boot: folder ready → lists, else save-setup.
- Save setup: pick the shared folder; optional seed fill.
- Lists: kind chips, list cards, editor for the open list.

## Phone install
Phone installs go through FlipSend. Do not ask Isaac to sideload.

## PC build
When it is time, and only when that PC is free: on `DESKTOP-DEQ5CA9` run `bash /mnt/c/Users/isaac/pc-build/build-apk.sh LISTS`. Output lands in `C:\Users\isaac\pcjobs\apks\all\`. Do not start a build unless Isaac asked for one.

## Agents
- Cloud agents must use model grok-4.6. Do not launch with the saved default.
- When a requested draft is ready and local checks pass, squash-merge it. Do not wait for an approval card.
- GitHub Actions often does not start because of an account spending limit. That is not a code failure.
- Local verify in this repo: `npm test` then `npx tsc --noEmit`.
