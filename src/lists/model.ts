// Lists pulled from OS task checklist notes. Several list kinds, not only to-dos.
// `numbered` = ordered steps. `numbers` = quiet signed running total. Do not mix them.

export type ListKind = "checklist" | "packing" | "ranked" | "numbered" | "simple" | "numbers";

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
  numbers: {
    label: "Numbers",
    hint: "Running total. + wins, − losses.",
    checks: false,
    emoji: "∑",
    accent: "#6F7B8C", // muted steel — quiet, not casino
  },
};

/** Unicode minus used in totals and the numbers hint. */
export const SIGNED_MINUS = "\u2212";

/**
 * Parse one list line as a signed number.
 * Whole trimmed line must be the number (optional +/−, optional $, US thousands commas).
 * Examples: `+12`, `-5`, `1,234.50`, `$12`, `+$12.50`.
 * Anything else is a note and is ignored by the running total.
 */
export function parseNumberLine(text: string): number | null {
  if (typeof text !== "string") return null;
  const s = text
    .trim()
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/\s+/g, "")
    .replace(/\$/g, "");
  if (!s) return null;
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d*)?$/.test(s)) return null;
  const bare = s.replace(/^[+-]/, "");
  if (!bare || bare === ".") return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function sumNumberItems(items: readonly { text: string }[]): number {
  let total = 0;
  for (const item of items) {
    const n = parseNumberLine(item.text);
    if (n != null) total += n;
  }
  return total;
}

function isWholeNumber(n: number): boolean {
  return Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
}

function groupInt(intStr: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Signed total: `+12`, `−5`, `0`; two decimals only when needed (`+12.50`). */
export function formatSignedTotal(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  if (abs < 1e-9) return "0";
  const body = isWholeNumber(abs)
    ? groupInt(String(Math.round(abs)))
    : (() => {
        const [intPart, dec] = abs.toFixed(2).split(".");
        return `${groupInt(intPart)}.${dec}`;
      })();
  return n < 0 ? `${SIGNED_MINUS}${body}` : `+${body}`;
}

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
