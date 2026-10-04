// Boot the save folder. Folder URI is the only thing kept in app-private storage.

import AsyncStorage from "@react-native-async-storage/async-storage";

const FOLDER_KEY = "stl_save_folder_uri";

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
    const folderUri = await AsyncStorage.getItem(FOLDER_KEY);
    state = folderUri
      ? { phase: "ready", folderUri }
      : { phase: "needs-folder", folderUri: null };
  } catch {
    state = { phase: "needs-folder", folderUri: null };
  }
  emit();
  return state;
}

export async function adoptFolder(folderUri: string): Promise<void> {
  await AsyncStorage.setItem(FOLDER_KEY, folderUri);
  state = { phase: "ready", folderUri };
  emit();
}
