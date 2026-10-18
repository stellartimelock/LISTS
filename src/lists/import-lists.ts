// Merge stellar-lists JSON into the live stl_lists_v1 array.
// Existing lists stay untouched. Other save entries are not rewritten here.

import { coerceUserList, type UserList } from "@/src/lists/model";

export const LISTS_STORAGE_KEY = "stl_lists_v1";
export const IMPORT_LISTS_INITIAL_FOLDER = "StellarTimeLock backups/FlipSend";

export type ParseListsResult =
  | { ok: true; lists: UserList[] }
  | { ok: false; message: string };

export interface MergeListsResult {
  lists: UserList[];
  addedLists: number;
  addedItems: number;
}

/** Wrapper {format,v,writtenAt,entries:{stl_lists_v1:[...]}} or a bare array of lists. */
export function parseStellarListsJson(raw: string): ParseListsResult {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, message: "That file isn't valid JSON." };
  }
  if (Array.isArray(value)) {
    return { ok: true, lists: value.map(coerceUserList).filter((list): list is UserList => list != null) };
  }
  if (!value || typeof value !== "object") {
    return { ok: false, message: "That file isn't a stellar-lists save." };
  }
  const rec = value as Record<string, unknown>;
  const entries = rec.entries;
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
    return { ok: false, message: "That file isn't a stellar-lists save." };
  }
  const listed = (entries as Record<string, unknown>).stl_lists_v1;
  if (!Array.isArray(listed)) {
    return { ok: false, message: "That file isn't a stellar-lists save." };
  }
  return { ok: true, lists: listed.map(coerceUserList).filter((list): list is UserList => list != null) };
}

/** Append lists whose id is new. Never rewrite an existing list. */
export function mergeImportedLists(existing: UserList[], incoming: UserList[]): MergeListsResult {
  const have = new Set(existing.map((list) => list.id));
  const added: UserList[] = [];
  for (const list of incoming) {
    if (have.has(list.id)) continue;
    have.add(list.id);
    added.push(list);
  }
  let addedItems = 0;
  for (const list of added) addedItems += list.items.length;
  return {
    lists: [...existing, ...added],
    addedLists: added.length,
    addedItems,
  };
}

export function formatAddedMessage(addedLists: number, addedItems: number): string {
  return `Added ${addedLists} lists, ${addedItems} items`;
}
