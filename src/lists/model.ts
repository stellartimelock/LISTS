// Lists pulled from OS task checklist notes. Several list kinds, not only to-dos.

export type ListKind = "checklist" | "packing" | "ranked" | "numbered" | "simple";

export interface ListKindMeta {
  label: string;
  hint: string;
  checks: boolean;
  emoji: string;
  /** Tint color for the kind chip / card accent. Uses theme tokens (hex). */
  accent: string;
}

export const LIST_KIND_META: Record<ListKind, ListKindMeta> = {
  checklist: {
    label: "Checklist",
    hint: "Check items off as you go.",
    checks: true,
    emoji: "✅",
    accent: "#3DDC97", // success green
  },
  packing: {
    label: "Packing",
    hint: "What to bring. Check when packed.",
    checks: true,
    emoji: "🧳",
    accent: "#7EC8E3", // teal
  },
  ranked: {
    label: "Ranked",
    hint: "Best first. Drag by changing the order.",
    checks: false,
    emoji: "🏆",
    accent: "#E8C56A", // gold
  },
  numbered: {
    label: "Numbered",
    hint: "Steps in order.",
    checks: false,
    emoji: "🔢",
    accent: "#A78BFA", // violet
  },
  simple: {
    label: "Simple",
    hint: "A plain list. No boxes.",
    checks: false,
    emoji: "📋",
    accent: "#8E98AB", // slate
  },
};

export interface ListItem {
  id: string;
  text: string;
  checked: boolean;
  note?: string;
}

export interface UserList {
  id: string;
  title: string;
  kind: ListKind;
  createdAt: number;
  updatedAt: number;
  items: ListItem[];
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyList(kind: ListKind): UserList {
  const now = Date.now();
  return {
    id: newId("list"),
    title: LIST_KIND_META[kind].label,
    kind,
    createdAt: now,
    updatedAt: now,
    items: [],
  };
}

export function importTaskNotes(entries: Record<string, unknown>): UserList[] {
  const notes = entries.xlm_files_plain_v1;
  if (!Array.isArray(notes)) return [];
  const now = Date.now();
  return notes
    .filter((note) => note && typeof note === "object" && (note as { kind?: string }).kind === "task")
    .map((raw) => {
      const note = raw as {
        id?: string;
        title?: string;
        items?: { id?: string; text?: string; checked?: boolean }[];
        createdAt?: number;
        updatedAt?: number;
      };
      return {
        id: typeof note.id === "string" ? note.id : newId("list"),
        title: (note.title || "Task list").trim() || "Task list",
        kind: "checklist" as const,
        createdAt: note.createdAt ?? now,
        updatedAt: note.updatedAt ?? now,
        items: (note.items ?? []).map((item) => ({
          id: typeof item.id === "string" ? item.id : newId("i"),
          text: (item.text ?? "").trim(),
          checked: item.checked === true,
        })),
      };
    });
}
