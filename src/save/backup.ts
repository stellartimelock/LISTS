// Copy the current save aside before replacing it. Reads stay untouched.

export function backupFileName(fileName: string): string {
  return `${fileName}.bak`;
}

export interface SaveBackup {
  name: string;
  body: string;
}

export interface WritePlan {
  backup: SaveBackup | null;
  nextBody: string;
}

/** Plan a write that keeps the previous bytes. A first save has nothing to copy. */
export function planBackupBeforeWrite(
  fileName: string,
  current: string | null,
  next: string,
): WritePlan {
  if (current == null) return { backup: null, nextBody: next };
  return {
    backup: { name: backupFileName(fileName), body: current },
    nextBody: next,
  };
}
