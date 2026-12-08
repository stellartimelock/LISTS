# Mega List — Master Reference

Read this before doing anything in this repo. Update it in the same PR when a decision changes. Cross-app context: STL_CORE/MASTER_ALL.md.

## Identity
- Repo: stellartimelock/LISTS
- Display name: Mega List
- Package: com.stellartimelock.lists
- Current version: 1.2.3 (versionCode 14, iOS buildNumber 12)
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
- Package stays `com.stellartimelock.lists`. Display name stays Mega List. Version stays 1.2.3 unless the change is more than docs/site.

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
- Root back calls `moveTaskToBack` and does not finish the activity.
- Superseded in 1.2.2 (see the 1.2.2 decision): the 15-minute / until-lock background lock and the fingerprint wrap are gone. Mega List stays signed in until sign-out. An older 1.1.x wrap is read once (one fingerprint tap) and then deleted.
- Seed field: `importantForAutofill=yes`, hints `password` and `seed`, stable id `megalist_seed_field`. Clearing the field asks autofill again.

## Decision — unlock, fingerprint, import (1.1.5)
Unlock is a two-step gate (folder grant, then key). `isStellarTimeLockInstalled()` runs on save-setup mount, including when the folder grant already exists and the screen skips to the key step.

Superseded in 1.2.2: new installs no longer write a wrap. When an older wrapped derived key exists, save-setup still auto-launches the fingerprint prompt once to adopt it into the saved session. Fingerprint is BIOMETRIC_STRONG only — no DEVICE_CREDENTIAL / PIN fallback on the prompt or the Keystore key. The wrap uses alias `megalist_derived_wrap_v2` and prefs `megalist_keystore_wrap_v2` so the old credential-allowed key is not reused.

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
- Create: full-width **New list** button → sheet (name + template). The Home filter dropdown filters by list type.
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

## Decision — stay signed in, filter dropdown (1.2.2, Isaac Dec 7 2026 10:27 PM AZ)
Isaac: "shouldnt Have to put my seed in every time. Once per install."
- **Root cause.** The only thing that survived a restart was a Keystore wrap of the derived key that needed a BIOMETRIC_STRONG prompt to write and another to read (1.1.5). It was written only if that prompt succeeded when the seed was entered. If the prompt was cancelled, no strong fingerprint was enrolled, or the wrap failed, the app showed a small "not saved" toast and saved nothing. The next cold start had no session, so it asked for the seed. On top of that, the 15-minute background lock (and until-phone-lock) cleared the in-memory key and sent the user back to save-setup. No session was ever kept in `expo-secure-store` (it was a dependency but unused). The 1.2.0 and 1.2.1 restyles did not touch any of this: the only auth-area changes since 1.1.8 are the relocate check in the gate and the boot hold for storage.
- **Now.** `src/auth/session-store.ts` + `session-port.ts`. After one seed entry (S…, recovery phrase, PICK_KEY or Create new key) the app derives the public G key (`src/auth/ed25519.ts`, pure BigInt, SHA-512 from expo-crypto) and saves only `{ v: 1, g, at }` under `stl_lists_session_v1` in expo-secure-store (Android Keystore backed). The seed is never written anywhere or logged. The derived key is not kept either, because nothing in Mega List uses it (saves are plain JSON).
- **Launch.** `resolveGateDestination` reads the saved session first. A saved session goes straight to Home. The one-time relocate offer still comes first when it is pending. There is no background lock now, and SessionLifecycle only keeps root back = move task to back.
- **Sign out** (Settings, `settings-sign-out`) deletes the saved session and any older fingerprint wrap, then returns to the key step. Uninstall removes the secure store with the app (`allowBackup` is false).
- **Older installs.** A 1.1.x fingerprint wrap, if present, is adopted once with one fingerprint tap on first launch and then deleted. If there is none, the seed is entered once after updating. Save files, folder grants and the storage keys (including the old "XLM Vault" ones) are untouched.
- **Tests.** `src/session-tests.ts`: a second launch skips the seed prompt (gate goes to `/(app)`); the only write is one small record under one key; neither the seed (S…, lowercase, hex, base64) nor any S… string appears in any stored value or log; sign out wipes it; a damaged record means signed out; ed25519 matches the RFC 8032 vectors and Node's own ed25519.
- **Home filter.** The sideways chip row is replaced by one full-width dropdown button (`lists-filter-button`, "All lists (6) ▾", at least 52px, gold outline, dark violet fill, 20sp). It opens a sheet (`lists-filter-menu`) with All plus each kind in use: emoji at full brightness, label, count, and a gold check on the selected row. Picking one filters and closes. Filter logic is unchanged. Component: `src/lists/FilterMenu.tsx`.

## Decision — muted gold (1.2.3, Isaac Dec 8 2026 7:30 AM AZ)
Isaac: "Fix the bottom banner. duller color, and then the line that goes around the icon itself, the bright yellow." Look-only change.
- Bottom banner strip: bright yellow→orange `#FFE259` → `#FFC247` → `#FF9F5A` becomes muted gold→soft amber `#D8C08A` → `#CBA96E` → `#C29A5E` (`assets/source/stl-banner.svg`, re-rendered to `assets/images/stl/stl-banner.png`). The black pill (white outline, white text "StellarTimeLock wallet 🚀"), the ink outline and the Play link are unchanged.
- Chrome gold token `stlBright.gold`: bright `#F5C842` becomes muted gold `#CDB069`. This covers the gear circle, the back-arrow circle, the New list button outline and text, the add **+** button outline and icon, the filter dropdown outline and chevron, the filter sheet outline, and the selected filter row outline and check.
- Unchanged: list-type outlines, including ranked `#F5C842` (`stlBright.kind.ranked`), the sky art, emojis, layout, wiring and the 1.2.2 sign-in.

## Seed
- The plain seed stays in process memory only and is never written to disk.
- 1.2.2: the seed is asked for once per install. Only the public G key is kept (expo-secure-store, Android Keystore backed). Sign out in Settings wipes it. An older 1.1.x fingerprint wrap (BIOMETRIC_STRONG only, no PIN fallback) is read once, adopted and deleted.
- The seed comes from the StellarTimeLock wallet `PICK_KEY` (`com.stellartimelock`, action `com.stellartimelock.wallet.action.PICK_KEY`).
- New users can **Create a new key** (generates random S… seed, must acknowledge backup) or **I already have a seed** (type S… or enter 12/24-word BIP-39 recovery phrase).
- Login is never skippable. The gate requires a persisted folder and a saved session (or one seed entry).
- Save-setup is a two-step wizard: Step 1 = folder (skipped when the grant is still persisted, shown once as the relocate offer for an older folder), Step 2 = From StellarTimeLock, then paste/phrase (fingerprint only when an older wrap exists). Step 2 is skipped for a signed-in phone.
- Settings: Import lists, change save folder, re-enter/replace seed, the signed-in public key, app version, developer byline, Sign out.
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
- Home has one full-width filter dropdown button (1.2.2). Its menu lists All plus each kind in use. The New list sheet grid wraps to two columns.
- Rank / numbered indexes have room for two digits (`minWidth: 36`).
- The list scrolls above the home indicator and the keyboard.
- Body copy is 20sp / 28 line-height and wraps inside its box (`flexShrink: 1`).

## Screens on main
- Boot: persisted folder grant AND a saved session → lists (no seed prompt). A saved folder without a session → save-setup key step (once per install). Missing grant → folder step.
- Save setup: two-step wizard — Step 1 allow `StellarTimeLock backups` (one-time; or the one-time relocate offer), Step 2 From StellarTimeLock / paste or phrase (fingerprint only to adopt an older wrap). Byline at the bottom of each step.
- Home: title “Mega List” + settings gear, full-width outlined gold **New list** button, filter dropdown (**All lists (N) ▾**, then one row per list type in use with its emoji and count), list cards (glyph, title, type · progress, ⋮ menu). Tapping a card opens the list full-screen; system back or ← returns to Home. System back on Home backgrounds the app. Quiet `numbers` is a running total, not casino chrome.
- New list sheet: name field, 13 templates (2-column grid), hint, optional starter items, **Create**.
- List view: type tag + hint, items card, add row, ranked/numbered up/down arrows, routine **Reset checks (N)**. Checklist/packing: checked items hide by default, **Show checked (N)** at the bottom of the editor, ask-why toggle, export check-off notes. Why? sheet on check-off when that setting is on; the item stays visible until Save/Skip, and cancel unchecks a fresh check-off. Checkable list cards show `checked/total`.
- Settings: Import lists, change folder, re-enter seed, Signed in (public key), other apps by dev, app version, “Mega List by StellarTimeLock” byline, Sign out.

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

## Play release prep (draft, branch `play-release-prep`; nothing published)
- Isaac, Dec 8 2026: "start preparing to release free open source to the play store." Prep only. Not decided yet: the license, the signing key, when the repo goes public, the Play developer account details.
- Drafts live in `docs/play/` (store listing, privacy policy, Data safety answers) and `docs/open-source/` (README sections, third-party licenses). `website/privacy.html` carries the draft privacy text (not live until merged and deployed).
- Branch changes: `blockedPermissions` in `app.json` (INTERNET, CAMERA, RECORD_AUDIO, SYSTEM_ALERT_WINDOW, MODIFY_AUDIO_SETTINGS, FOREGROUND_SERVICE*, POST_NOTIFICATIONS, READ/WRITE_EXTERNAL_STORAGE; none are used by the code), and `plugins/withPlayUploadSigning.js` (adds a `playUpload` signing config only when the four STL_UPLOAD_* values are set; no key is in the repo).
- Do not add a LICENSE, make the repo public, upload to Play, or create a keystore until Isaac decides.
