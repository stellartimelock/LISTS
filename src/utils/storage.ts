// In-process document store. Writes go through SaveFolder (temp + rename).
// No device-bound encryption. Keys come from the wallet seed only when a
// caller asks — this layer stores plain JSON.

import { getSaveState } from "@/src/save/controller";
import { readLive, writeLive, type SaveFolderConfig } from "@/src/save/folder";

export type JsonValue = string | number | boolean | null | object | unknown[];

let entries: Record<string, unknown> = {};
let loaded = false;
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let config: SaveFolderConfig | null = null;
let persistError: Error | null = null;

const listeners = new Set<() => void>();

export function configureStorage(next: SaveFolderConfig): void {
  config = next;
}

export function subscribeStorage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

export function getPersistError(): Error | null {
  return persistError;
}

export async function hydrateStorage(): Promise<void> {
  if (loaded) return;
  const folder = getSaveState().folderUri;
  if (!folder || !config) {
    loaded = true;
    return;
  }
  try {
    const raw = await readLive(folder, config);
    if (raw) {
      const parsed = JSON.parse(raw) as { entries?: Record<string, unknown> };
      if (parsed?.entries && typeof parsed.entries === "object") {
        entries = { ...parsed.entries };
      }
    }
  } catch {
    entries = {};
  }
  loaded = true;
  emit();
}

function serialize(): string {
  return (
    JSON.stringify({
      format: config?.format ?? (config?.type ? `stellar-${config.type}` : "stellar-app"),
      v: 1,
      writtenAt: Date.now(),
      entries,
    }) + "\n"
  );
}

async function flush(): Promise<void> {
  const folder = getSaveState().folderUri;
  if (!folder || !config) return;
  try {
    await writeLive(folder, config, serialize());
    persistError = null;
  } catch (e) {
    persistError = e instanceof Error ? e : new Error(String(e));
    throw persistError;
  }
}

function schedulePersist(): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void flush().catch(() => undefined);
  }, 250);
}

export const storage = {
  async getItem<T>(key: string, fallback: T): Promise<T> {
    if (!loaded) await hydrateStorage();
    if (!(key in entries)) return fallback;
    return entries[key] as T;
  },
  async setItem(key: string, value: JsonValue): Promise<boolean> {
    if (!loaded) await hydrateStorage();
    entries[key] = value;
    schedulePersist();
    emit();
    return true;
  },
  async removeItem(key: string): Promise<boolean> {
    if (!loaded) await hydrateStorage();
    delete entries[key];
    schedulePersist();
    emit();
    return true;
  },
};

/** Write one key and flush through the normal save path. Rolls back on overwrite-guard or I/O failure. */
export async function setItemNow(key: string, value: JsonValue): Promise<void> {
  if (!loaded) await hydrateStorage();
  const had = Object.prototype.hasOwnProperty.call(entries, key);
  const prev = entries[key];
  entries[key] = value;
  try {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    await flush();
    emit();
  } catch (e) {
    if (had) entries[key] = prev;
    else delete entries[key];
    throw e;
  }
}

export function importEntries(next: Record<string, unknown>): void {
  entries = { ...entries, ...next };
  schedulePersist();
  emit();
}

export function peekEntries(): Record<string, unknown> {
  return { ...entries };
}
