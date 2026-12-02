// Shared folder save (JS port of STL_CORE SaveFolder for this Expo app).
// Writes <tree>/<App>/<type>/<file> through SAF, or <tree>/<type>/<file> when
// the granted tree already is the app folder. Temp file + rename.
// The seed is never written here.

import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

import { getSessionKeep } from "@/src/native/session-keep";
import { planBackupBeforeWrite } from "@/src/save/backup";
import {
  SUGGESTED_SAVE_FOLDER,
  suggestedTreeDocumentUri,
} from "@/src/save/folder-permission";
import { OverwriteNeedsConfirm, assessOverwrite } from "@/src/save/overwrite";

const MIME = "application/octet-stream";

export interface SaveFolderConfig {
  /** Display folder under the shared root, e.g. "Shopping" or "Funny Money". */
  appFolder: string;
  /** Parent of the app folder. Empty string = write at the picked root. */
  rootFolder: string;
  type: string;
  fileName: string;
  /** Document format label written into the JSON envelope. */
  format?: string;
}

type SafApi = {
  requestDirectoryPermissionsAsync: (
    initialUri?: string,
  ) => Promise<{ granted: boolean; directoryUri?: string }>;
  createFileAsync: (parentUri: string, fileName: string, mimeType: string) => Promise<string>;
  readDirectoryAsync: (dirUri: string) => Promise<string[]>;
  makeDirectoryAsync?: (parentUri: string, dirName: string) => Promise<string>;
};

function saf(): SafApi | null {
  const api = (
    FileSystem as unknown as { StorageAccessFramework?: SafApi }
  ).StorageAccessFramework;
  if (!api?.requestDirectoryPermissionsAsync || !api.createFileAsync || !api.readDirectoryAsync) {
    return null;
  }
  return api;
}

function decodeName(uri: string): string {
  try {
    return decodeURIComponent(uri);
  } catch {
    return uri;
  }
}

function matchesFile(uri: string, fileName: string): boolean {
  const decoded = decodeName(uri).toLowerCase();
  const want = fileName.toLowerCase();
  if (decoded.endsWith(`${want}.tmp`)) return false;
  return decoded.endsWith(want);
}

function matchesDir(uri: string, dirName: string): boolean {
  const decoded = decodeName(uri).replace(/\/+$/, "");
  const tail = decoded.split("/").pop() ?? decoded;
  const cleaned = tail.replace(/^primary:/i, "").split(":").pop() ?? tail;
  return cleaned.toLowerCase() === dirName.toLowerCase();
}

async function listDir(dirUri: string): Promise<string[]> {
  const api = saf();
  if (!api) return [];
  try {
    return await api.readDirectoryAsync(dirUri);
  } catch {
    return [];
  }
}

async function findNamed(dirUri: string, name: string, kind: "file" | "dir"): Promise<string | null> {
  const items = await listDir(dirUri);
  return (
    items.find((uri) => (kind === "file" ? matchesFile(uri, name) : matchesDir(uri, name))) ?? null
  );
}

async function ensureDir(parentUri: string, name: string): Promise<string> {
  const existing = await findNamed(parentUri, name, "dir");
  if (existing) return existing;
  const api = saf();
  if (api?.makeDirectoryAsync) {
    try {
      return await api.makeDirectoryAsync(parentUri, name);
    } catch {
      /* fall through — write into the parent */
    }
  }
  return parentUri;
}

async function ensureFile(dirUri: string, fileName: string): Promise<string> {
  const existing = await findNamed(dirUri, fileName, "file");
  if (existing) return existing;
  const api = saf();
  if (!api) throw new Error("This phone cannot save into the chosen folder.");
  return api.createFileAsync(dirUri, fileName, MIME);
}

async function readUri(uri: string): Promise<string | null> {
  try {
    return await FileSystem.readAsStringAsync(uri);
  } catch {
    return null;
  }
}

export function labelForFolderUri(uri: string | null | undefined): string | null {
  if (!uri) return null;
  try {
    const decoded = decodeURIComponent(uri);
    const marker = decoded.includes("/tree/") ? "/tree/" : "/document/";
    const at = decoded.lastIndexOf(marker);
    const tail = at >= 0 ? decoded.slice(at + marker.length) : decoded;
    const path = tail.replace(/^primary:/i, "").replace(/:/g, "/");
    if (!path || path === "primary") return "Internal storage";
    return path;
  } catch {
    return "Chosen folder";
  }
}

export async function pickFolder(): Promise<string | null> {
  if (Platform.OS !== "android") return null;
  const native = getSessionKeep();
  if (native) {
    const uri = await native.pickSaveTree(SUGGESTED_SAVE_FOLDER);
    return uri || null;
  }
  const api = saf();
  if (!api) return null;
  try {
    const res = await api.requestDirectoryPermissionsAsync(suggestedTreeDocumentUri());
    if (res.granted && res.directoryUri) return res.directoryUri;
    return null;
  } catch {
    return null;
  }
}

/** Last path segment of a SAF tree/document URI ("Lists", "StellarTimeLock backups"). */
export function treeLeafName(uri: string): string {
  const label = labelForFolderUri(uri) ?? "";
  const parts = label.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? "";
}

/** Read <rootUri>/<segments...> without creating anything. Null when any part is missing. */
export async function readRelativeFile(rootUri: string, segments: readonly string[]): Promise<string | null> {
  if (!rootUri || segments.length === 0) return null;
  let dir = rootUri;
  for (const name of segments.slice(0, -1)) {
    const child = await findNamed(dir, name, "dir");
    if (!child) return null;
    dir = child;
  }
  const file = await findNamed(dir, segments[segments.length - 1]!, "file");
  if (!file) return null;
  const text = await readUri(file);
  return text && text.trim() ? text : null;
}

export async function resolveAppDir(
  rootUri: string,
  config: Pick<SaveFolderConfig, "rootFolder" | "appFolder">,
): Promise<string> {
  let dir = rootUri;
  // The granted tree already is StellarTimeLock backups/<App>: save in it.
  if (!config.rootFolder && config.appFolder && treeLeafName(rootUri).toLowerCase() === config.appFolder.toLowerCase()) {
    return dir;
  }
  if (config.rootFolder) dir = await ensureDir(dir, config.rootFolder);
  if (config.appFolder) dir = await ensureDir(dir, config.appFolder);
  return dir;
}

export async function resolveTypeDir(
  rootUri: string,
  config: SaveFolderConfig,
): Promise<string> {
  let dir = await resolveAppDir(rootUri, config);
  if (config.type) dir = await ensureDir(dir, config.type);
  return dir;
}

/** Write a file under <App>/<extra...>/, not the live Lists.os type folder. */
export async function writeUnderAppFolder(
  rootUri: string,
  config: Pick<SaveFolderConfig, "rootFolder" | "appFolder">,
  extraFolders: readonly string[],
  fileName: string,
  text: string,
): Promise<string> {
  let dir = await resolveAppDir(rootUri, config);
  for (const name of extraFolders) {
    if (name) dir = await ensureDir(dir, name);
  }
  const uri = await ensureFile(dir, fileName);
  await FileSystem.writeAsStringAsync(uri, text);
  return uri;
}

export async function readLive(
  rootUri: string,
  config: SaveFolderConfig,
): Promise<string | null> {
  const dir = await resolveTypeDir(rootUri, config);
  const main = await findNamed(dir, config.fileName, "file");
  if (main) {
    const text = await readUri(main);
    if (text && text.trim()) return text;
  }
  const tmp = await findNamed(dir, `${config.fileName}.tmp`, "file");
  if (!tmp) return null;
  return readUri(tmp);
}

export async function writeLive(
  rootUri: string,
  config: SaveFolderConfig,
  text: string,
  opts?: { confirm?: boolean },
): Promise<void> {
  const dir = await resolveTypeDir(rootUri, config);
  const current = await readLive(rootUri, config);
  const assessment = assessOverwrite(current, text);
  if (!assessment.allow && !opts?.confirm) {
    throw new OverwriteNeedsConfirm(assessment);
  }
  const plan = planBackupBeforeWrite(config.fileName, current, text);
  if (plan.backup) {
    const bakUri = await ensureFile(dir, plan.backup.name);
    await FileSystem.writeAsStringAsync(bakUri, plan.backup.body);
    const copied = await readUri(bakUri);
    if (copied !== plan.backup.body) {
      throw new Error("Backup check failed — the previous save was not copied.");
    }
  }
  try {
    const tmpName = `${config.fileName}.tmp`;
    const tmpUri = await ensureFile(dir, tmpName);
    await FileSystem.writeAsStringAsync(tmpUri, text);
    const written = await readUri(tmpUri);
    if (written !== text) throw new Error("Save check failed — the temp file did not match.");
    const liveUri = await ensureFile(dir, config.fileName);
    await FileSystem.writeAsStringAsync(liveUri, text);
    const live = await readUri(liveUri);
    if (live !== text) throw new Error("Save check failed — the live file did not match.");
  } catch (error) {
    if (plan.backup) {
      const liveUri = await findNamed(dir, config.fileName, "file");
      if (liveUri) {
        try {
          await FileSystem.writeAsStringAsync(liveUri, plan.backup.body);
        } catch {
          /* the thrown error is the failed write */
        }
      }
    }
    throw error;
  }
}

/** Look for StellarOS.os near the picked folder so we can import old records. */
export async function findOsSave(rootUri: string): Promise<string | null> {
  const names = ["StellarOS.os", "Stellar OS.os"];
  const direct = await findNamed(rootUri, "StellarOS.os", "file");
  if (direct) return readUri(direct);
  for (const folder of ["OS", "Stellar OS", "StellarOS"]) {
    const child = await findNamed(rootUri, folder, "dir");
    if (!child) continue;
    for (const name of names) {
      const file = await findNamed(child, name, "file");
      if (file) {
        const text = await readUri(file);
        if (text) return text;
      }
    }
    const saves = await findNamed(child, "saves", "dir");
    if (saves) {
      const file = await findNamed(saves, "StellarOS.os", "file");
      if (file) return readUri(file);
    }
  }
  return null;
}

export function parseOsEntries(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object") return {};
    const rec = value as Record<string, unknown>;
    if (rec.format === "stellar-os" && rec.entries && typeof rec.entries === "object") {
      return rec.entries as Record<string, unknown>;
    }
    return rec;
  } catch {
    return {};
  }
}
