// JSON sidecar for check-off reasons. Lives under OS/Lists/exports/.

import {
  itemHasCheckOffNote,
  type CheckReason,
  type UserList,
} from "@/src/lists/model";

export const REASONS_EXPORT_FORMAT = "stellar-list-reasons" as const;
export const REASONS_EXPORT_VERSION = 1;
export const REASONS_EXPORT_SUBDIR = "exports";

export interface ReasonsExportItem {
  id: string;
  text: string;
  checkReason?: CheckReason;
  checkNote?: string;
  website?: string;
  checkedAt?: number;
}

export interface ReasonsExport {
  format: typeof REASONS_EXPORT_FORMAT;
  v: typeof REASONS_EXPORT_VERSION;
  exportedAt: number;
  listId: string;
  listTitle: string;
  items: ReasonsExportItem[];
}

export function buildReasonsExport(list: UserList, exportedAt: number): ReasonsExport {
  return {
    format: REASONS_EXPORT_FORMAT,
    v: REASONS_EXPORT_VERSION,
    exportedAt,
    listId: list.id,
    listTitle: list.title,
    items: list.items.filter(itemHasCheckOffNote).map((item) => {
      const row: ReasonsExportItem = { id: item.id, text: item.text };
      if (item.checkReason) row.checkReason = item.checkReason;
      if (item.checkNote) row.checkNote = item.checkNote;
      if (item.website) row.website = item.website;
      if (item.checkedAt != null) row.checkedAt = item.checkedAt;
      return row;
    }),
  };
}

export function reasonsExportFileName(list: UserList, exportedAt: number): string {
  const slug = (list.title || "list")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "list";
  return `reasons-${slug}-${exportedAt}.json`;
}
