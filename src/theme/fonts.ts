// App-wide font family options — OS-native faces that read as distinct stacks.
// No bundled font files; names are Platform-resolved for iOS / Android / web.

import { Platform } from "react-native";

export type FontId =
  | "system"
  | "serif"
  | "monospace"
  | "rounded"
  | "condensed";

export const FONT_IDS: readonly FontId[] = [
  "system",
  "serif",
  "monospace",
  "rounded",
  "condensed",
] as const;

export const FONT_LABELS: Record<FontId, string> = {
  system: "System default",
  serif: "Serif",
  monospace: "Monospace",
  rounded: "Rounded",
  condensed: "Condensed",
};

/** Sample shown in the Settings font picker for each option. */
export const FONT_PREVIEW_SAMPLE = "Mega List — The quick brown fox 0123456789";

export const DEFAULT_FONT_ID: FontId = "system";

/**
 * Platform fontFamily values. `undefined` = RN system default (no override).
 * Generic CSS names like "serif" do not resolve on iOS — use real faces.
 */
export const FONT_FAMILIES: Record<FontId, string | undefined> = {
  system: undefined,
  serif: Platform.select({
    ios: "Georgia",
    android: "serif",
    web: 'Georgia, "Times New Roman", Times, serif',
    default: "serif",
  }),
  monospace: Platform.select({
    ios: "Menlo",
    android: "monospace",
    web: 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace',
    default: "monospace",
  }),
  // Softer geometric faces — clearly different from system grotesque.
  rounded: Platform.select({
    ios: "AvenirNext-Regular",
    // Android has no rounded UI face; medium + slightly open metrics still reads apart.
    android: "sans-serif-medium",
    web: 'ui-rounded, "Avenir Next Rounded", "Hiragino Maru Gothic ProN", "Segoe UI Rounded", system-ui, sans-serif',
    default: undefined,
  }),
  condensed: Platform.select({
    ios: "AvenirNextCondensed-DemiBold",
    android: "sans-serif-condensed",
    web: '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Condensed", sans-serif',
    default: "sans-serif-condensed",
  }),
};

export function isFontId(v: unknown): v is FontId {
  return typeof v === "string" && (FONT_IDS as readonly string[]).includes(v);
}

export function resolveFontFamily(fontId: FontId): string | undefined {
  return FONT_FAMILIES[fontId];
}
