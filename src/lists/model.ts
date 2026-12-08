// Lists pulled from OS task checklist notes. Several list kinds, not only to-dos.
// `numbered` = ordered steps. `numbers` = quiet signed running total. Do not mix them.

import { getTemplate, isTemplateId, type TemplateId } from "@/src/lists/templates";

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
    hint: "Best first. Use the arrows to move items.",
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

export type CheckReason = "website" | "closed" | "other";

export const CHECK_REASONS: readonly CheckReason[] = ["website", "closed", "other"];

/** Lists imported with this id prefix ask why on check-off until the user turns it off. */
export const ASK_REASON_ID_PREFIX = "list_azleads_";

export interface ListItem {
  id: string;
  text: string;
  checked: boolean;
  note?: string;
  checkReason?: CheckReason;
  checkNote?: string;
  website?: string;
  checkedAt?: number;
}

export interface UserList {
  id: string;
  title: string;
  kind: ListKind;
  createdAt: number;
  updatedAt: number;
  items: ListItem[];
  /** When omitted, defaults on for `list_azleads_*` and off for everyone else. */
  askReason?: boolean;
  /** Template tag from the New list sheet (1.2.0). Omitted on older lists. */
  template?: TemplateId;
  /** Routine lists: local day (YYYY-MM-DD) the checks were last cleared. */
  resetDay?: string;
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

/** New list from the New list sheet. Blank title falls back to the template label. */
export function listFromTemplate(
  templateId: TemplateId,
  opts: { title?: string; starters?: boolean; now?: number } = {},
): UserList {
  const t = getTemplate(templateId);
  const now = opts.now ?? Date.now();
  const title = (opts.title ?? "").trim() || t.label;
  const list: UserList = {
    id: newId("list"),
    title,
    kind: t.kind,
    createdAt: now,
    updatedAt: now,
    items: (opts.starters === false ? [] : t.starters).map((text, i) => ({
      id: `${newId("i")}_${i}`,
      text,
      checked: false,
    })),
  };
  if (templateId !== t.kind) list.template = templateId;
  if (t.dailyReset) list.resetDay = localDay(now);
  return list;
}

/** Ranked/numbered order: move one item up (-1) or down (+1). Out-of-range is a no-op. */
export function moveItem<T>(items: readonly T[], index: number, delta: -1 | 1): T[] {
  const next = items.slice();
  const to = index + delta;
  if (index < 0 || index >= next.length || to < 0 || to >= next.length) return next;
  const [row] = next.splice(index, 1);
  next.splice(to, 0, row as T);
  return next;
}

/** Kinds whose order matters get up/down arrows. */
export function isOrderedKind(kind: ListKind): boolean {
  return kind === "ranked" || kind === "numbered";
}

export function localDay(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Uncheck every item. Check-off notes are cleared with the check. */
export function resetChecks(list: UserList, now: number): UserList {
  return {
    ...list,
    updatedAt: now,
    items: list.items.map((item) => (item.checked ? clearCheckOff(item) : item)),
    ...(list.template === "routine" ? { resetDay: localDay(now) } : {}),
  };
}

/** Routine lists clear their checks on the first open of a new local day. */
export function applyDailyReset(list: UserList, now: number): UserList {
  if (list.template !== "routine") return list;
  const today = localDay(now);
  if (list.resetDay === today) return list;
  if (!list.items.some((item) => item.checked)) return { ...list, resetDay: today };
  return resetChecks(list, now);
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
        items: (note.items ?? []).map((item, index) => coerceListItem(item, index)).filter((item): item is ListItem => item != null),
      };
    });
}

export function isCheckReason(value: unknown): value is CheckReason {
  return value === "website" || value === "closed" || value === "other";
}

export function defaultAskReason(listId: string): boolean {
  return typeof listId === "string" && listId.startsWith(ASK_REASON_ID_PREFIX);
}

export function listAsksReason(list: Pick<UserList, "id" | "askReason">): boolean {
  return typeof list.askReason === "boolean" ? list.askReason : defaultAskReason(list.id);
}

/** Checklist and packing hide checked items by default. Other kinds have no checkboxes. */
export function hidesCheckedByDefault(kind: ListKind): boolean {
  return LIST_KIND_META[kind].checks;
}

export function countCheckedItems(items: readonly Pick<ListItem, "checked">[]): number {
  let n = 0;
  for (const item of items) if (item.checked) n++;
  return n;
}

/**
 * View filter only. Checked rows stay on the list document (and in export).
 * `pendingWhyId` keeps the item on screen while the Why? sheet is open.
 */
export function visibleListItems<T extends Pick<ListItem, "id" | "checked">>(
  items: readonly T[],
  opts: { hideChecked: boolean; pendingWhyId?: string | null },
): T[] {
  if (!opts.hideChecked) return items.slice();
  const pending = opts.pendingWhyId ?? null;
  return items.filter((item) => !item.checked || item.id === pending);
}

export function formatListCardMeta(list: Pick<UserList, "kind" | "items">): string {
  const meta = LIST_KIND_META[list.kind];
  if (list.kind === "numbers") {
    return `${meta.label} · ${formatSignedTotal(sumNumberItems(list.items))}`;
  }
  const total = list.items.length;
  if (meta.checks && total > 0) {
    return `${meta.label} · ${countCheckedItems(list.items)}/${total}`;
  }
  return `${meta.label} · ${total} item${total !== 1 ? "s" : ""}`;
}

/**
 * Card subtitle under a list's title. When the title is just the type name, the type is left out
 * so the card does not say the same word twice ("Routine / Routine").
 */
export function formatCardSubtitle(
  list: Pick<UserList, "kind" | "items">,
  typeLabel: string,
  title: string,
): string {
  const full = formatListCardMeta(list);
  const counts = full.slice(full.indexOf(" · ") + 3);
  if (title.trim().toLowerCase() !== typeLabel.trim().toLowerCase()) return `${typeLabel} · ${counts}`;
  if (list.kind === "numbers") return `Total ${counts}`;
  if (LIST_KIND_META[list.kind].checks && list.items.length > 0) return `${counts} checked`;
  return counts;
}

export function showCheckedToggleLabel(showChecked: boolean, checkedCount: number): string {
  return showChecked ? `Hide checked (${checkedCount})` : `Show checked (${checkedCount})`;
}

export function shouldShowCheckedToggle(
  kind: ListKind,
  items: readonly Pick<ListItem, "id" | "checked">[],
  opts: { showChecked: boolean; pendingWhyId?: string | null },
): boolean {
  if (!LIST_KIND_META[kind].checks) return false;
  const checked = countCheckedItems(items);
  if (checked === 0) return false;
  if (opts.showChecked) return true;
  const pending = opts.pendingWhyId ?? null;
  return items.some((item) => item.checked && item.id !== pending);
}

function copyItemNote(from: { note?: string }, into: ListItem): ListItem {
  if (typeof from.note === "string") into.note = from.note;
  return into;
}

/** Drop check-off reason fields. Keeps `{id,text,checked}` plus the optional item note. */
export function clearCheckOff(item: ListItem): ListItem {
  return copyItemNote(item, { id: item.id, text: item.text, checked: false });
}

/** Check without a reason (Skip, or askReason off). */
export function markChecked(item: ListItem, checkedAt: number): ListItem {
  return copyItemNote(item, { id: item.id, text: item.text, checked: true, checkedAt });
}

export function applyCheckOff(
  item: ListItem,
  input: {
    checkReason: CheckReason;
    checkNote?: string;
    website?: string;
    checkedAt: number;
  },
): ListItem {
  const next = copyItemNote(item, {
    id: item.id,
    text: item.text,
    checked: true,
    checkReason: input.checkReason,
    checkedAt: input.checkedAt,
  });
  const note = input.checkNote?.trim();
  if (note) next.checkNote = note;
  if (input.checkReason === "website") {
    const site = normalizeWebsite(input.website ?? "");
    if (site) next.website = site;
  }
  return next;
}

/** Add https:// when the typed URL has no scheme. */
export function normalizeWebsite(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return `https:${s}`;
  return `https://${s}`;
}

/** Basic URL check after https:// is filled in. */
export function isValidWebsite(raw: string): boolean {
  const url = normalizeWebsite(raw);
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname;
    if (!host) return false;
    if (host === "localhost") return true;
    if (!host.includes(".") || host.startsWith(".") || host.endsWith(".")) return false;
    return /^[a-z0-9.-]+$/i.test(host);
  } catch {
    return false;
  }
}

export function websiteHost(website: string | undefined): string {
  const raw = (website ?? "").trim();
  if (!raw) return "";
  const withProto = normalizeWebsite(raw);
  try {
    return new URL(withProto).hostname.replace(/^www\./i, "") || raw;
  } catch {
    return raw.replace(/^https?:\/\//i, "").split("/")[0] ?? raw;
  }
}

/** One muted line under a checked item, or null when there is nothing to show. */
export function formatReasonLine(item: ListItem): string | null {
  if (!item.checked) return null;
  const note = item.checkNote?.trim() ?? "";
  if (item.checkReason === "website") {
    const host = websiteHost(item.website);
    const site = host ? `Website: ${host}` : "Website";
    return note ? `${site} · ${note}` : site;
  }
  if (item.checkReason === "closed") {
    return note ? `Permanently closed · ${note}` : "Permanently closed";
  }
  if (item.checkReason === "other") {
    return note || "Other";
  }
  return note || null;
}

export function itemHasCheckOffNote(item: ListItem): boolean {
  return item.checkReason != null || !!(item.checkNote && item.checkNote.trim());
}

export function coerceListItem(raw: unknown, index = 0): ListItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const text = typeof item.text === "string" ? item.text : "";
  const id = typeof item.id === "string" && item.id ? item.id : `i_import_${index}`;
  const next: ListItem = {
    id,
    text,
    checked: item.checked === true,
  };
  if (typeof item.note === "string") next.note = item.note;
  if (isCheckReason(item.checkReason)) next.checkReason = item.checkReason;
  if (typeof item.checkNote === "string") next.checkNote = item.checkNote;
  if (typeof item.website === "string") next.website = item.website;
  if (typeof item.checkedAt === "number" && Number.isFinite(item.checkedAt)) next.checkedAt = item.checkedAt;
  return next;
}

export function coerceUserList(raw: unknown): UserList | null {
  if (!raw || typeof raw !== "object") return null;
  const list = raw as Record<string, unknown>;
  if (typeof list.id !== "string" || !list.id) return null;
  const itemsRaw = Array.isArray(list.items) ? list.items : [];
  const next: UserList = {
    id: list.id,
    title: typeof list.title === "string" ? list.title : "",
    kind: isListKind(list.kind) ? list.kind : "simple",
    createdAt: typeof list.createdAt === "number" ? list.createdAt : 0,
    updatedAt: typeof list.updatedAt === "number" ? list.updatedAt : 0,
    items: itemsRaw.map(coerceListItem).filter((item): item is ListItem => item != null),
  };
  if (typeof list.askReason === "boolean") next.askReason = list.askReason;
  if (isTemplateId(list.template) && list.template !== next.kind) next.template = list.template;
  if (typeof list.resetDay === "string") next.resetDay = list.resetDay;
  return next;
}

function isListKind(value: unknown): value is ListKind {
  return typeof value === "string" && value in LIST_KIND_META;
}
