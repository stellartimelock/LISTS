// Mega List save layout (1.2.0). Auto-save lives under the suite folder:
//   StellarTimeLock backups/Lists/lists/Lists.os
// Older builds wrote OS/Lists/lists/Lists.json under whatever folder was
// picked. Those files are read (copy-only) and never moved or deleted.

export const SUITE_ROOT_FOLDER = "StellarTimeLock backups";
export const LISTS_APP_FOLDER = "Lists";

export const LISTS_SAVE = {
  rootFolder: "",
  appFolder: LISTS_APP_FOLDER,
  type: "lists",
  fileName: "Lists.os",
  format: "stellar-lists",
} as const;

/** Same JSON envelope as Lists.os. Written by 1.1.x and earlier. */
export const LISTS_LEGACY_FILE = "Lists.json";

/**
 * Paths checked under the current folder and every earlier folder for older
 * saves. Read only. Order does not matter: lists merge by id.
 */
export const LEGACY_LIST_PATHS: readonly (readonly string[])[] = [
  ["OS", "Lists", "lists", LISTS_LEGACY_FILE],
  ["OS", "Lists", LISTS_LEGACY_FILE],
  ["Mega List", "OS", "Lists", "lists", LISTS_LEGACY_FILE],
  ["Mega List", "OS", "Lists", LISTS_LEGACY_FILE],
  [LISTS_APP_FOLDER, "lists", LISTS_LEGACY_FILE],
  ["lists", LISTS_LEGACY_FILE],
];
