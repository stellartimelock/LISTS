// Boot the save folder. The URI is kept only after a read+write persistable grant,
// and only while persistedUriPermissions still lists that grant.
//
// 1.2.0: Mega List auto-saves under `StellarTimeLock backups/Lists/`. When the
// kept grant is an older folder (placement "other"), the app offers once to
// point at `StellarTimeLock backups` (STL_CORE relocateOffer). Every earlier
// folder is remembered so its old files can be read (copy-only).

import AsyncStorage from "@react-native-async-storage/async-storage";

import { LISTS_APP_FOLDER } from "@/src/lists/save-config";
import { androidFolderStore } from "@/src/save/folder-store";
import {
  commitPersistedFolder,
  folderPlacement,
  validateStoredFolder,
  type FolderPlacement,
} from "@/src/save/folder-permission";
import { labelForFolderUri } from "@/src/save/folder";

export type SavePhase = "needs-folder" | "ready";

export interface SaveState {
  phase: SavePhase;
  folderUri: string | null;
  placement: FolderPlacement;
}

type Listener = (state: SaveState) => void;

export const LEGACY_FOLDERS_KEY = "stl_lists_legacy_folders_v1";
export const RELOCATE_ASKED_KEY = "stl_lists_relocate_asked_v1";

let state: SaveState = { phase: "needs-folder", folderUri: null, placement: "other" };
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener(state);
}

function placementOf(uri: string | null): FolderPlacement {
  return folderPlacement(labelForFolderUri(uri), LISTS_APP_FOLDER);
}

export function getSaveState(): SaveState {
  return state;
}

export function subscribeSave(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function bootSave(): Promise<SaveState> {
  try {
    const check = await validateStoredFolder(androidFolderStore());
    state = check.needsPrompt
      ? { phase: "needs-folder", folderUri: null, placement: "other" }
      : { phase: "ready", folderUri: check.uri, placement: placementOf(check.uri) };
  } catch {
    state = { phase: "needs-folder", folderUri: null, placement: "other" };
  }
  emit();
  return state;
}

/** Earlier folders (copy-only reads). Never released, never written. */
export async function legacyFolders(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(LEGACY_FOLDERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((u): u is string => typeof u === "string" && !!u) : [];
  } catch {
    return [];
  }
}

async function rememberLegacyFolder(uri: string | null): Promise<void> {
  if (!uri) return;
  const known = await legacyFolders();
  if (known.includes(uri)) return;
  await AsyncStorage.setItem(LEGACY_FOLDERS_KEY, JSON.stringify([...known, uri]));
}

/** True when the kept folder is an older pick and the one-time offer was not shown yet. */
export async function shouldOfferRelocate(): Promise<boolean> {
  if (state.phase !== "ready" || state.placement !== "other") return false;
  return (await AsyncStorage.getItem(RELOCATE_ASKED_KEY)) !== "1";
}

/** "Not now" on the one-time offer. Auto-save keeps using the current folder. */
export async function declineRelocate(): Promise<void> {
  await AsyncStorage.setItem(RELOCATE_ASKED_KEY, "1");
}

export async function adoptFolder(folderUri: string): Promise<void> {
  const previous = state.folderUri;
  await commitPersistedFolder(androidFolderStore(), folderUri);
  if (previous && previous !== folderUri) await rememberLegacyFolder(previous);
  await AsyncStorage.setItem(RELOCATE_ASKED_KEY, "1");
  state = { phase: "ready", folderUri, placement: placementOf(folderUri) };
  emit();
}
