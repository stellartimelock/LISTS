// Boot the save folder. The URI is kept only after a read+write persistable grant,
// and only while persistedUriPermissions still lists it.

import { androidFolderStore } from "@/src/save/folder-store";
import { commitPersistedFolder, validateStoredFolder } from "@/src/save/folder-permission";

export type SavePhase = "needs-folder" | "ready";

export interface SaveState {
  phase: SavePhase;
  folderUri: string | null;
}

type Listener = (state: SaveState) => void;

let state: SaveState = { phase: "needs-folder", folderUri: null };
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener(state);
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
      ? { phase: "needs-folder", folderUri: null }
      : { phase: "ready", folderUri: check.uri };
  } catch {
    state = { phase: "needs-folder", folderUri: null };
  }
  emit();
  return state;
}

export async function adoptFolder(folderUri: string): Promise<void> {
  await commitPersistedFolder(androidFolderStore(), folderUri);
  state = { phase: "ready", folderUri };
  emit();
}
