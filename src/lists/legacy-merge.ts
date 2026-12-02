// Copy-only merge of older Lists saves into the live document.
// Lists merge by id (newer updatedAt wins). Other keys only fill gaps.
// Each source is merged once, so a list deleted later does not come back.

import { coerceUserList, type UserList } from "@/src/lists/model";

export const LISTS_KEY = "stl_lists_v1";
export const MIGRATED_KEY = "stl_lists_migrated_v1";

export interface LegacySource {
  /** Stable id: folder URI + relative path. */
  key: string;
  raw: string;
}

export interface LegacyMergeResult {
  entries: Record<string, unknown>;
  changed: boolean;
  addedLists: number;
  merged: string[];
}

export function migratedKeys(entries: Record<string, unknown>): Set<string> {
  const raw = entries[MIGRATED_KEY];
  return new Set(Array.isArray(raw) ? raw.filter((k): k is string => typeof k === "string") : []);
}

function entriesOf(raw: string): Record<string, unknown> | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (Array.isArray(value)) return { [LISTS_KEY]: value };
  if (!value || typeof value !== "object") return null;
  const rec = value as Record<string, unknown>;
  if (rec.entries && typeof rec.entries === "object" && !Array.isArray(rec.entries)) {
    return rec.entries as Record<string, unknown>;
  }
  return null;
}

function listsOf(value: unknown): UserList[] {
  if (!Array.isArray(value)) return [];
  return value.map(coerceUserList).filter((list): list is UserList => list != null);
}

/** Merge lists by id. Order: current lists first, then new ones in source order. */
export function mergeListsById(
  current: readonly UserList[],
  incoming: readonly UserList[],
): { lists: UserList[]; added: number; replaced: number } {
  const out = current.slice();
  const at = new Map(out.map((list, i) => [list.id, i]));
  let added = 0;
  let replaced = 0;
  for (const list of incoming) {
    const i = at.get(list.id);
    if (i == null) {
      at.set(list.id, out.length);
      out.push(list);
      added++;
    } else if ((list.updatedAt ?? 0) > (out[i]!.updatedAt ?? 0)) {
      out[i] = list;
      replaced++;
    }
  }
  return { lists: out, added, replaced };
}

export function mergeLegacySources(
  entries: Record<string, unknown>,
  sources: readonly LegacySource[],
): LegacyMergeResult {
  const done = migratedKeys(entries);
  let next: Record<string, unknown> = { ...entries };
  let lists = listsOf(next[LISTS_KEY]);
  let addedLists = 0;
  let listsChanged = false;
  const merged: string[] = [];
  for (const source of sources) {
    if (done.has(source.key)) continue;
    const legacy = entriesOf(source.raw);
    if (!legacy) continue;
    const result = mergeListsById(lists, listsOf(legacy[LISTS_KEY]));
    if (result.added || result.replaced) {
      lists = result.lists;
      addedLists += result.added;
      listsChanged = true;
    }
    for (const [key, value] of Object.entries(legacy)) {
      if (key === LISTS_KEY || key === MIGRATED_KEY) continue;
      if (!(key in next)) next[key] = value;
    }
    done.add(source.key);
    merged.push(source.key);
  }
  if (!merged.length) return { entries, changed: false, addedLists: 0, merged };
  if (listsChanged) next[LISTS_KEY] = lists;
  next = { ...next, [MIGRATED_KEY]: [...done] };
  return { entries: next, changed: true, addedLists, merged };
}
