# Lists — Master Reference

Read this before doing anything in this repo. Update it in the same PR when a decision changes. Cross-app context: STL_CORE/MASTER_ALL.md.

## Identity
- Repo: stellartimelock/LISTS
- Display name: Lists
- Package: com.stellartimelock.lists
- Current version: 1.0.0 (versionCode 1)
- Stack: Expo / React Native
- Signing: shared release key with sibling apps. Never generate a new keystore.

## Purpose
Several kinds of lists (checklist, packing, ranked, numbered, simple). Not only to-dos. Pulled from OS task notes.

Source of truth for the feature was stellartimelock/STELLAR_OS (shopping/task notes, src/notebook/calendar, src/notebook bills, src/music, ledger). This is not a new product sketch.

## Save
- Path: OS/Lists/lists/Lists.json
- Format: stellar-lists
- Overwrite protection: temp file + rename. Confirm before empty or much smaller writes.
- Seed stays in memory only. Keys come from the wallet seed (StellarTimeLock PICK_KEY).

## Standing rules
- Dark theme. Body text about 20sp.
- No new keystore. Package id does not change.
- Display names drop "Stellar", except StellarTimeLock.
