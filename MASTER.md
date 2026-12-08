# Mega List — Master Reference

Read this before doing anything in this repo. Update it in the same PR when a decision changes. Cross-app context: STL_CORE/MASTER_ALL.md.

## Identity
- Repo: stellartimelock/LISTS
- Display name: Mega List
- Package: com.stellartimelock.lists
- Current version: 1.2.1 (versionCode 12, iOS buildNumber 10)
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
- Package stays `com.stellartimelock.lists`. Display name stays Mega List. Version stays 1.2.1 unless the change is more than docs/site.

## Purpose
Several kinds of lists: checklist, packing, ranked, numbered, simple, and numbers. Not only to-dos.

`numbered` is ordered steps (1. 2. 3.). `numbers` is a quiet signed running-total list. Do not overload `numbered`.

Pulled out of Stellar OS (OS task / checklist notes). As of 4 Oct 2026 Isaac said Stellar OS is obsolete. Do not rebuild Stellar OS, do not chase its build failures, and do not put Mega List back into it.

If the chosen folder still has an old `StellarOS.os` and this app has no lists yet, Home can import those old task notes as checklists. That is leftover import only.

## Decision — hidden numbers mode (1.1.3)
Quiet list kind `numbers` (New list option “Numbers”, muted steel accent, ∑). Not casino-branded. No chips/dice chrome.

Each line is stored as item text. The whole trimmed line must parse as a signed number (optional `+`/`-`/`−`, optional `$`, US thousands commas like `1,234.50`). Examples: `+12`, `-5`, `$12`, `+$12.50`. Any other line stays as a note and is ignored by the sum.

Running total = sum of parseable lines. Shown live in the editor and quietly on the list card (`Numbers · +24.50`). Format: signed, two decimals only when needed (`+12`, `−5`, `+12.50`).

Persists as `kind: "numbers"` on `UserList` in `stl_lists_v1`. Old lists unchanged. `numbered` is still “steps in order.”

## Decision — folder grant and unlock session (1.1.4)
Isaac on a OnePlus (Android SDK 36) had to pick the save folder and retype the seed every time he left with system back.

Root cause: Android 12+ finishes the root activity on back (Expo's `invokeDefaultOnBackPressed` calls through to finish on API 31+). That drops the JS heap. The folder string in app-private storage was not a persistable SAF grant, and launch never checked `persistedUriPermissions`. The seed lived only in that heap, so a new activity asked for both again. The seed field also had no autofill hints and a new native view id whenever it was opened, so Fortress could not fill it twice.

- 1.1.4–1.1.8 suggested `StellarTimeLock backups/Mega List`. Since 1.2.0 the picker opens on `StellarTimeLock backups` (`EXTRA_INITIAL_URI`); see Save.
- On grant, `takePersistableUriPermission` with read and write. Store the URI only after `persistedUriPermissions` lists that read+write grant.
- On launch, trust the stored URI only when that list still covers it. Prompt once when the URI is missing or the grant is gone. If the system cannot be asked, do not prompt.
- Older trees with `OS/Lists/lists/Lists.json` are read only (copy-only merge since 1.2.0). Before a write, copy the current live file to `<file>.bak` and verify the copy.
- List JSON stays plain. No device-bound encryption of the save.
- Root back calls `moveTaskToBack` and does not finish the activity. The derived key stays for the process lifetime.
- Background lock, chosen in Settings: 15 minutes (default) or until the phone locks. Either one clears the in-memory key only. The keystore wrap remains.
- Cold start unwraps an Android Keystore AES-GCM copy of the 32-byte derived key with BIOMETRIC_STRONG only. No DEVICE_CREDENTIAL / PIN fallback. The plain seed is never stored. Sign-out deletes the wrap.
- Seed field: `importantForAutofill=yes`, hints `password` and `seed`, stable id `megalist_seed_field`. Clearing the field asks autofill again.

## Decision — unlock, fingerprint, import (1.1.5)
Unlock is a two-step gate (folder grant, then key). `isStellarTimeLockInstalled()` runs on save-setup mount, including when the folder grant already exists and the screen skips to the key step.

When a wrapped derived key exists, save-setup auto-launches the fingerprint prompt. Fingerprint is BIOMETRIC_STRONG only — no DEVICE_CREDENTIAL / PIN fallback on the prompt or the Keystore key. The wrap uses alias `megalist_derived_wrap_v2` and prefs `megalist_keystore_wrap_v2` so the old credential-allowed key is not reused.

If fingerprint is cancelled or there is no wrap: offer **From StellarTimeLock** (`PICK_KEY`, action `com.stellartimelock.wallet.action.PICK_KEY`, package `com.stellartimelock`, `secret` extra, `PICK_KEY` permission). Paste / recovery phrase is the last option. After a successful seed / phrase / PICK_KEY / create-new unlock, store the wrap automatically. Do not swallow wrap failures; show a short message. Cache only the 32-byte derived key, never the seed.

`PICK_KEY` sends intent extra `requestId` (UUID). The returned `requestId` must match. A wallet `error` extra is shown to the user; resultCode 0 is not treated as a cancel when that extra is present.

Settings has **Import lists**: Android SAF `ACTION_OPEN_DOCUMENT` (JSON / any mime), initial folder hinted to `/sdcard/StellarTimeLock backups/Lists/` (was FlipSend before 1.2.0) via `DocumentsContract.EXTRA_INITIAL_URI` when possible. Parses a stellar-lists JSON wrapper `{format,v,writtenAt,entries:{stl_lists_v1:[...]}}` or a bare array of lists. Appends only lists whose id is not already present. Never modifies existing lists. Leaves other `entries` keys alone. Saves through the normal save path (overwrite guard). Shows `Added N lists, M items`. Re-importing the same file adds 0. Invalid files show an error and change nothing.

## Decision — check-off reasons and export (1.1.6)
Per-list boolean `askReason` on `UserList`. Default ON when the list id starts with `list_azleads_`, OFF otherwise. Toggle lives in that list's options menu: **Ask why when checking off**.

When it is on and the user checks an item, the item is checked immediately (never blocked) and a **Why?** bottom sheet offers **Has a website** (URL field, `keyboardType` url, auto-`https://`, basic validation), **Permanently closed**, and **Other**, plus an optional note. **Save** stores the reason. **Skip** leaves the item checked with no reason.

Optional item fields: `checkReason` (`website` | `closed` | `other`), `checkNote`, `website`, `checkedAt` (ms). Old `{id,text,checked}` files load as before. Unchecking clears those fields. A small muted line under a checked item shows the reason (`Website: example.com` / `Permanently closed` / note text); tap it to edit.

**Export check-off notes** in the same menu writes `{format:'stellar-list-reasons',v:1,exportedAt,listId,listTitle,items:[...]}` for items that have a reason or note into `Lists/exports/` (under the save folder), then opens the Android share sheet (FlipSend).

## Decision — hide checked items (1.1.7)
Isaac: "When I check something off, it should hide it."

Checked items stay on the list document. `checked`, `checkReason`, `checkNote`, `website`, and `checkedAt` are not deleted. Export check-off notes still walks every item.

Hide is on by default for every kind with checkboxes (checklist, packing). No per-list stored setting: a session **Show checked (N)** / **Hide checked (N)** control at the bottom of the editor is enough to review or uncheck. Ranked, numbered, simple, and numbers have no checkboxes, so they are unchanged.

When **Ask why when checking off** is on, the item is still checked immediately (1.1.6). It stays on screen while the Why? sheet is open. **Save** stores the reason and the item hides. **Skip** leaves it checked with no reason and it hides. Back or tapping the scrim **cancels** a fresh check-off: the item is unchecked and stays visible. Cancelling an edit of an existing reason does not uncheck.

List cards for checkable lists show progress as `checked/total` (e.g. `Checklist · 2/5`) from the full item array. Ranked/numbered indexes follow the visible rows (no gaps). Numbers running totals still sum every line.

## Save
- Writes go through `src/save/folder.ts`, the JS port of STL_CORE SaveFolder (prepare / relocateOffer semantics). Expo app: no Kotlin STL_CORE dependency.
- Auto-save path: `StellarTimeLock backups/Lists/lists/Lists.os` (`LISTS_SAVE` in `src/lists/save-config.ts`). No "where to save" choice.
- Android still needs one SAF grant. First run asks once for the `StellarTimeLock backups` folder (picker opens there). If the granted tree is `StellarTimeLock backups/Lists` the app writes inside it directly.
- Relocate offer (once): if the kept grant is an older pick (for example `StellarTimeLock backups/Mega List`), save-setup asks once to pick `StellarTimeLock backups`. **Not now** keeps the old folder and writes `Lists/lists/Lists.os` inside it. The choice is remembered (`stl_lists_relocate_asked_v1`).
- Copy-only migration: every earlier folder URI is remembered (`stl_lists_legacy_folders_v1`, grants are never released). On load the app reads `OS/Lists/lists/Lists.json`, `OS/Lists/Lists.json`, `Mega List/OS/Lists/lists/Lists.json`, `Mega List/OS/Lists/Lists.json`, `Lists/lists/Lists.json`, `lists/Lists.json` under the current and earlier folders and merges lists by id (newer `updatedAt` wins; other keys only fill gaps). Each source merges once (`stl_lists_migrated_v1`), so a list deleted later does not come back. Old files are never moved, renamed, or deleted.
- Changing the folder (setup or Settings) flushes pending writes first, then reloads from the new folder (fixes 1.1.x not reloading after a folder change).
- Format: `stellar-lists`. Envelope is `{ format, v, writtenAt, entries }`. List documents live under `stl_lists_v1`. Optional per-list fields since 1.2.0: `template`, `resetDay`.
- The folder URI is kept in app-private storage (`stl_save_folder_uri`) only together with a persistable read+write grant.
- Overwrite protection: back up the live file to `Lists.os.bak` and verify it, write a `.tmp` and verify it, then write the live file and verify. Confirm before empty or much smaller writes.
- List documents are plain JSON. The keystore wrap is the derived key only, not the lists.

## Decision — 1.2.0 redesign, create flow, templates (Isaac, Dec 2 2026)
Isaac: "Theme needs redesign" and "were missing a bunch of lists way to create new ones". He approved the redesign and the new create flow.
- Icon: unchanged from 1.1.x (original Mega List icon files in `assets/images/` and `website/icon.png`). Isaac reviewed a new stacked-cards icon on PR #19 and said the old icon was better, so it was dropped.
- Theme: the original Deep Space palette is kept, with cyan/teal `#7EC8E3` as the main accent (buttons, selected chips, toggles) and gold `#E8C56A` used sparingly (key, seed, inline messages). The original kind tints are kept: checklist green, packing teal, ranked gold, numbered violet, simple slate, numbers muted steel. The 1.2.0 layout stays: body 20sp, meta 18sp, title 26sp, tighter cards, and no 🌌 in the header. The 14-colour widget accent picker and the "OS —" font sample are gone. Isaac on PR #19: "The old icon and colors were better. Keep the overall layout thats good."
- Create: full-width **New list** button → sheet (name + template). Home chips filter by list type.
- Templates (kind behaviour reused): Checklist, Shopping, Packing, Chores / Routine, Ranked, Wishlist, Gift list, Bucket list, Reading / Watch, Numbered, Simple, Ideas / Notes, Numbers. Shopping, Packing, and Routine offer starter items (switch in the sheet).
- Ranked and numbered lists reorder with up/down arrows.
- Chores / Routine: checks clear on the first open of a new local day, plus a **Reset checks (N)** button.

## Decision — StellarTimeLock look (1.2.1, Isaac approved the Theme design Dec 7 2026)
This is a look-only restyle. Wiring, screens, features and the 1.2.0 layout are unchanged. The original app icon is kept.
- Background: a bright cartoon StellarTimeLock sky (blue `#4F7CF5` → violet `#7A5CF8` → orchid `#C85CF0` → pink `#FF7EC8`) with planets, a rocket, stars and clouds. It sits behind Home and List detail only (`src/components/StlSpaceBackground.tsx`). The art is static PNGs in `assets/images/stl/`, rendered from `assets/source/bg-home.svg` / `bg-detail.svg` by `assets/source/render-stl-art.py`. No SVG runtime is needed.
- Tokens: `stlBright` in `src/theme/presets.ts`.
  - Cards are deep violet `rgba(29,17,80,.95)` with a 2px outline per kind: checklist `#46E6A0`, packing `#7EE0F2`, ranked `#F5C842`, numbered/numbers `#C4B0FF`, simple `#DAD3F5`. Reading/Watch overrides to `#FF9EC7`.
  - Cards have a hard ink `#2A1466` shadow.
- Buttons and chips:
  - **New list** and the add **+** are outlined gold `#F5C842` on a dark fill (no solid fill).
  - Gear and back arrow sit in 48px outlined gold circles.
  - Filter chips are 48px tall.
  - **Show checked** / **Reset checks** are outlined teal `#7EE0F2`.
- List detail: the kind tag and hint sit in a dark rounded panel. The title and lead have an ink text shadow so they read on the sky.
- Emojis: kind emojis on cards, chips, the New list picker and detail render full colour, with no opacity or tint (same as 1.2.0).
- Wallet banner: pinned at the bottom of Home and List detail (`src/components/PromoBanner.tsx`).
  - Look: an 80px yellow→orange strip with a rounded top, plus the system-nav safe area. A black pill with a white 2px outline and white text reads exactly "StellarTimeLock wallet 🚀".
  - Tapping anywhere on the strip opens the wallet's Google Play listing: package `com.stellartimelock` (MASTER_ALL wallet row), `market://details?id=com.stellartimelock`, falling back to `https://play.google.com/store/apps/details?id=com.stellartimelock`.
  - Accessibility label: "StellarTimeLock wallet on Google Play".
  - The banner sits in the layout flow, so scrolling content ends above it. It hides while the keyboard is up.
  - The banner never promises free money or a giveaway; it only names the wallet (Isaac, Dec 7 2026).

## Seed
- The plain seed stays in process memory only and is never written to disk.
- Fingerprint (BIOMETRIC_STRONG only) unwraps a Keystore-wrapped derived key. It never receives the seed. No PIN / device-credential fallback.
- The seed comes from the StellarTimeLock wallet `PICK_KEY` (`com.stellartimelock`, action `com.stellartimelock.wallet.action.PICK_KEY`).
- New users can **Create a new key** (generates random S… seed, must acknowledge backup) or **I already have a seed** (type S… or enter 12/24-word BIP-39 recovery phrase).
- Login is never skippable. The gate requires a persisted folder and an unlock (in-memory session or keystore).
- Save-setup is a two-step wizard: Step 1 = folder (skipped when the grant is still persisted, shown once as the relocate offer for an older folder), Step 2 = fingerprint when a wrap exists, otherwise From StellarTimeLock, then paste/phrase last. Neither requirement can be skipped.
- Settings: Import lists, change save folder, re-enter/replace seed, 15-minute background lock or until the phone locks, app version, developer byline.
- Root back moves the task to the background.

## Reset
- A reset requires typing `RESET`.

## Standing rules
- Deep Space dark theme for Settings, save setup and sheets. Since 1.2.1, Home and List detail sit on the bright StellarTimeLock sky (see the 1.2.1 decision). Body text about 20sp / 28 line-height.
- Compact sizing: screens fill the phone without oversized hero blocks. New controls stay at the existing settings density.
- Saves auto-save under `StellarTimeLock backups/<App>/` (this app: `StellarTimeLock backups/Lists/`). New saves are `.os`.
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
- Home filter chips scroll sideways in one row (they are filters, not create actions). The New list sheet grid wraps to two columns.
- Rank / numbered indexes have room for two digits (`minWidth: 36`).
- The list scrolls above the home indicator and the keyboard.
- Body copy is 20sp / 28 line-height and wraps inside its box (`flexShrink: 1`).

## Screens on main
- Boot: persisted folder grant AND in-memory unlock → lists. Persisted folder without an unlock → save-setup key step (auto fingerprint when a keystore wrap exists). Missing grant → folder step.
- Save setup: two-step wizard — Step 1 allow `StellarTimeLock backups` (one-time; or the one-time relocate offer), Step 2 fingerprint / From StellarTimeLock / paste or phrase. Byline at the bottom of each step.
- Home: title “Mega List” + settings gear, full-width outlined gold **New list** button, filter chips (All + one per list type in use), list cards (glyph, title, type · progress, ⋮ menu). Tapping a card opens the list full-screen; system back or ← returns to Home. System back on Home backgrounds the app. Quiet `numbers` is a running total, not casino chrome.
- New list sheet: name field, 13 templates (2-column grid), hint, optional starter items, **Create**.
- List view: type tag + hint, items card, add row, ranked/numbered up/down arrows, routine **Reset checks (N)**. Checklist/packing: checked items hide by default, **Show checked (N)** at the bottom of the editor, ask-why toggle, export check-off notes. Why? sheet on check-off when that setting is on; the item stays visible until Save/Skip, and cancel unchecks a fresh check-off. Checkable list cards show `checked/total`.
- Settings: Import lists, change folder, re-enter seed, unlock timeout, other apps by dev, app version, “Mega List by StellarTimeLock” byline, sign-out.

## Phone install
Phone installs go through FlipSend. Do not ask Isaac to sideload.

## PC build
When it is time, and only when that PC is free: on `DESKTOP-DEQ5CA9` run `bash /mnt/c/Users/isaac/pc-build/build-apk.sh LISTS`. Output lands in `C:\Users\isaac\pcjobs\apks\all\`. Do not start a build unless Isaac asked for one.

## Agents
- Cloud agents must use model grok-4.6. Do not launch with the saved default.
- When a requested draft is ready and local checks pass, squash-merge it. Do not wait for an approval card.
- GitHub Actions often does not start because of an account spending limit. That is not a code failure.
- Local verify in this repo: `npm test` then `npx tsc --noEmit`.
- Transitive security: override `uuid` to 11.1.1 and `decode-uri-component` to the CJS vendor of 0.5.0. Do not bump expo-router to 58 while this app is on Expo SDK 57.
