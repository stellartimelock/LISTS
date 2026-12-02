// Read older Lists saves for the copy-only merge. Nothing here writes,
// moves, renames, or deletes a file.

import { LEGACY_LIST_PATHS } from "@/src/lists/save-config";
import { type LegacySource } from "@/src/lists/legacy-merge";
import { legacyFolders } from "@/src/save/controller";
import { readRelativeFile } from "@/src/save/folder";

export function legacySourceKey(folderUri: string, path: readonly string[]): string {
  return `${folderUri}::${path.join("/")}`;
}

export async function readLegacySources(
  currentFolder: string,
  skip: ReadonlySet<string>,
): Promise<LegacySource[]> {
  const folders = [currentFolder, ...(await legacyFolders())].filter(
    (uri, i, all) => !!uri && all.indexOf(uri) === i,
  );
  const out: LegacySource[] = [];
  for (const folder of folders) {
    for (const path of LEGACY_LIST_PATHS) {
      const key = legacySourceKey(folder, path);
      if (skip.has(key)) continue;
      const raw = await readRelativeFile(folder, path);
      if (raw) out.push({ key, raw });
    }
  }
  return out;
}
