import { MIGRATED_KEY, mergeLegacySources, migratedKeys } from "@/src/lists/legacy-merge";
import { LISTS_SAVE } from "@/src/lists/save-config";
import { readLegacySources } from "@/src/save/legacy";
import { configureStorage } from "@/src/utils/storage";

configureStorage({ ...LISTS_SAVE }, async (folderUri, entries) => {
  const sources = await readLegacySources(folderUri, migratedKeys(entries));
  if (!sources.length) return { entries, changed: false };
  const result = mergeLegacySources(entries, sources);
  return { entries: result.entries, changed: result.changed && MIGRATED_KEY in result.entries };
});
