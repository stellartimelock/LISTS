// Persist the SAF tree with read+write, then trust it only while
// persistedUriPermissions still lists that grant. Prompt again only when
// the stored URI is missing or the grant is actually gone.

/** The one folder the system picker opens on. Mega List saves inside it under Lists/. */
export const SUGGESTED_SAVE_FOLDER = "StellarTimeLock backups";

export type FolderPlacement = "suite" | "app" | "other";

/**
 * Where a granted tree sits (port of STL_CORE SaveFolder placement):
 * - "suite": the tree is `StellarTimeLock backups` itself → save under `<app>/`.
 * - "app":   the tree is `StellarTimeLock backups/<app>` → save in it directly.
 * - "other": anything else (older picks such as `StellarTimeLock backups/Mega List`).
 */
export function folderPlacement(label: string | null | undefined, appFolder: string): FolderPlacement {
  if (!label) return "other";
  const parts = label.split("/").map((p) => p.trim()).filter(Boolean);
  const leaf = (parts[parts.length - 1] ?? "").toLowerCase();
  const parent = (parts[parts.length - 2] ?? "").toLowerCase();
  const suite = SUGGESTED_SAVE_FOLDER.toLowerCase();
  if (leaf === suite) return "suite";
  if (leaf === appFolder.toLowerCase() && parent === suite) return "app";
  return "other";
}

export interface PersistedUriPermission {
  uri: string;
  read: boolean;
  write: boolean;
}

export interface FolderPermissionStore {
  readStoredUri(): Promise<string | null>;
  writeStoredUri(uri: string): Promise<void>;
  clearStoredUri(): Promise<void>;
  persistedUriPermissions(): Promise<PersistedUriPermission[]>;
  /** takePersistableUriPermission with read and write. */
  takePersistableUriPermission(uri: string): Promise<void>;
}

export type FolderCheckReason = "missing" | "persisted" | "revoked" | "unchecked";

export interface FolderCheck {
  uri: string | null;
  needsPrompt: boolean;
  reason: FolderCheckReason;
}

export function urisMatch(a: string, b: string): boolean {
  if (a === b) return true;
  try {
    return decodeURIComponent(a) === decodeURIComponent(b);
  } catch {
    return false;
  }
}

/** Document URI the system picker can open on the suggested backup tree. */
export function suggestedTreeDocumentUri(relative: string = SUGGESTED_SAVE_FOLDER): string {
  const docId = `primary:${relative.replace(/^\/+|\/+$/g, "")}`;
  return `content://com.android.externalstorage.documents/document/${encodeURIComponent(docId)}`;
}

export function permissionCovers(perms: PersistedUriPermission[], uri: string): boolean {
  return perms.some((perm) => urisMatch(perm.uri, uri) && perm.read && perm.write);
}

export async function validateStoredFolder(store: FolderPermissionStore): Promise<FolderCheck> {
  const stored = await store.readStoredUri();
  if (!stored) return { uri: null, needsPrompt: true, reason: "missing" };
  try {
    const perms = await store.persistedUriPermissions();
    if (permissionCovers(perms, stored)) {
      return { uri: stored, needsPrompt: false, reason: "persisted" };
    }
    return { uri: null, needsPrompt: true, reason: "revoked" };
  } catch {
    // The system could not be asked. The grant is not known to be gone.
    return { uri: stored, needsPrompt: false, reason: "unchecked" };
  }
}

export async function commitPersistedFolder(store: FolderPermissionStore, uri: string): Promise<void> {
  await store.takePersistableUriPermission(uri);
  const perms = await store.persistedUriPermissions();
  if (!permissionCovers(perms, uri)) {
    throw new Error("Couldn't keep access to that folder.");
  }
  await store.writeStoredUri(uri);
}
