// List templates for the New list sheet. A template is a base kind (behavior)
// plus a label, glyph, and optional starter items. No new storage format:
// lists keep `kind`, and `template` is an optional tag on UserList.

import type { ListKind } from "@/src/lists/model";

export type TemplateId =
  | "checklist"
  | "packing"
  | "ranked"
  | "numbered"
  | "simple"
  | "numbers"
  | "shopping"
  | "wishlist"
  | "bucket"
  | "watch"
  | "ideas"
  | "gifts"
  | "routine";

export interface ListTemplate {
  id: TemplateId;
  label: string;
  kind: ListKind;
  glyph: string;
  hint: string;
  /** Optional starter rows. The New list sheet can turn them off. */
  starters: readonly string[];
  /** Checks reset on the first open of a new day. */
  dailyReset?: boolean;
}

export const LIST_TEMPLATES: readonly ListTemplate[] = [
  { id: "checklist", label: "Checklist", kind: "checklist", glyph: "✓", hint: "Check items off as you go.", starters: [] },
  { id: "shopping", label: "Shopping", kind: "checklist", glyph: "🛒", hint: "Groceries and errands. Check when it's in the cart.", starters: ["Milk", "Eggs", "Bread"] },
  { id: "packing", label: "Packing", kind: "packing", glyph: "🧳", hint: "What to bring. Check when packed.", starters: ["Phone charger", "Toothbrush", "ID and wallet"] },
  { id: "routine", label: "Chores / Routine", kind: "checklist", glyph: "↻", hint: "Checks clear each new day.", starters: ["Make bed", "Dishes", "Take out trash"], dailyReset: true },
  { id: "ranked", label: "Ranked", kind: "ranked", glyph: "🏆", hint: "Best first. Use the arrows to move items.", starters: [] },
  { id: "wishlist", label: "Wishlist", kind: "ranked", glyph: "★", hint: "Things you want, most wanted first.", starters: [] },
  { id: "gifts", label: "Gift list", kind: "checklist", glyph: "🎁", hint: "Who gets what. Check when bought.", starters: [] },
  { id: "bucket", label: "Bucket list", kind: "checklist", glyph: "⛰", hint: "Big things to do someday.", starters: [] },
  { id: "watch", label: "Reading / Watch", kind: "checklist", glyph: "📖", hint: "Books, shows, and movies. Check when done.", starters: [] },
  { id: "numbered", label: "Numbered", kind: "numbered", glyph: "1.", hint: "Steps in order.", starters: [] },
  { id: "simple", label: "Simple", kind: "simple", glyph: "•", hint: "A plain list. No boxes.", starters: [] },
  { id: "ideas", label: "Ideas / Notes", kind: "simple", glyph: "✎", hint: "Quick ideas and notes.", starters: [] },
  { id: "numbers", label: "Numbers", kind: "numbers", glyph: "∑", hint: "Running total. + wins, − losses.", starters: [] },
];

const BY_ID = new Map<string, ListTemplate>(LIST_TEMPLATES.map((t) => [t.id, t]));

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && BY_ID.has(value);
}

export function getTemplate(id: TemplateId): ListTemplate {
  return BY_ID.get(id)!;
}

/** The template a list shows as: its own tag, else the base template for its kind. */
export function templateForList(list: { kind: ListKind; template?: TemplateId }): ListTemplate {
  if (list.template && BY_ID.has(list.template)) return BY_ID.get(list.template)!;
  return BY_ID.get(list.kind)!;
}
