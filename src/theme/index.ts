// Theme tokens. Deep Space is the only palette (hex lives in presets.ts).
// AppearanceProvider persists the font choice and remounts after a font change.

export {
  colors,
  AppearanceProvider,
  useAppearance,
  type AppearanceState,
} from "@/src/theme/appearance";

export { type ColorTokens } from "@/src/theme/presets";

export {
  FONT_IDS,
  FONT_LABELS,
  FONT_FAMILIES,
  FONT_PREVIEW_SAMPLE,
  DEFAULT_FONT_ID,
  isFontId,
  resolveFontFamily,
  type FontId,
} from "@/src/theme/fonts";

export { radii, spacing, typography, widgetSizes, phoneFit } from "@/src/theme/layout";
export { shadow } from "@/src/theme/shadow";

// ── Per-widget accent palette (picker + brightness) ──────────────────

import { colors } from "@/src/theme/appearance";

/** Pickable widget accent keys (persisted on WidgetInstance.color). */
export type WidgetColorId =
  | "cyan"
  | "gold"
  | "success"
  | "warning"
  | "danger"
  | "cobalt"
  | "violet"
  | "magenta"
  | "orange"
  | "mint"
  | "rose"
  | "slate"
  | "azure"
  | "lime";

export const DEFAULT_WIDGET_COLOR: WidgetColorId = "cyan";
/** Full tone — matches today's cyan/teal chrome. */
export const DEFAULT_WIDGET_BRIGHTNESS = 1;

/** Ordered swatches for the color picker UI. */
export const WIDGET_COLOR_IDS: readonly WidgetColorId[] = [
  "cyan",
  "azure",
  "cobalt",
  "violet",
  "magenta",
  "rose",
  "danger",
  "orange",
  "gold",
  "warning",
  "lime",
  "success",
  "mint",
  "slate",
] as const;

/**
 * Base colors for each pickable id — always read from the live token bag
 * so swatches follow the active app theme.
 */
export const widgetColors: Record<WidgetColorId, string> = {
  get cyan() {
    return colors.teal;
  },
  get gold() {
    return colors.gold;
  },
  get success() {
    return colors.success;
  },
  get warning() {
    return colors.warning;
  },
  get danger() {
    return colors.danger;
  },
  get cobalt() {
    return colors.accent.secondary;
  },
  get violet() {
    return colors.palette.widget.violet;
  },
  get magenta() {
    return colors.palette.widget.magenta;
  },
  get orange() {
    return colors.palette.widget.orange;
  },
  get mint() {
    return colors.palette.widget.mint;
  },
  get rose() {
    return colors.palette.widget.rose;
  },
  get slate() {
    return colors.palette.widget.slate;
  },
  get azure() {
    return colors.palette.widget.azure;
  },
  get lime() {
    return colors.palette.widget.lime;
  },
};

const COLOR_IDS = new Set<string>(WIDGET_COLOR_IDS);

export function isWidgetColorId(v: unknown): v is WidgetColorId {
  return typeof v === "string" && COLOR_IDS.has(v);
}

function parseHexRgb(hex: string): [number, number, number] | null {
  if (!hex.startsWith("#")) return null;
  const raw =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  if (raw.length !== 7) return null;
  const r = parseInt(raw.slice(1, 3), 16);
  const g = parseInt(raw.slice(3, 5), 16);
  const b = parseInt(raw.slice(5, 7), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return [r, g, b];
}

/**
 * Mix a base token color toward the app background.
 * brightness=1 → exact token; brightness=0 → ~28% of the token into bg
 * (clearly darker / muted).
 */
export function applyWidgetBrightness(
  baseHex: string,
  brightness: number,
): string {
  const t = Math.max(0, Math.min(1, brightness));
  if (t >= 1) return baseHex;
  const base = parseHexRgb(baseHex);
  const bg = parseHexRgb(colors.bg.primary);
  if (!base || !bg) return baseHex;
  const minMix = 0.28;
  const f = minMix + (1 - minMix) * t;
  const r = Math.round(base[0] * f + bg[0] * (1 - f));
  const g = Math.round(base[1] * f + bg[1] * (1 - f));
  const b = Math.round(base[2] * f + bg[2] * (1 - f));
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** ~15% alpha fill for accent chips / muted backgrounds. */
export function widgetAccentMuted(accentHex: string): string {
  const rgb = parseHexRgb(accentHex);
  if (!rgb) return colors.tealMuted;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.15)`;
}

function relativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;
  const lin = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

/**
 * Readable text on a solid accent fill.
 * Uses textOnAccent / textOnAccentInverse tokens only — never invents hex.
 * Mid-dark accents (muted red/gold) fail AA with both body text and near-black;
 * prefer the bright on-accent token unless the fill is clearly light.
 */
export function contrastTextOn(bgHex: string): string {
  const bgL = relativeLuminance(bgHex);
  if (bgL == null) return colors.textOnAccent;
  const light = colors.textOnAccent;
  const dark = colors.textOnAccentInverse;
  const lightL = relativeLuminance(light) ?? 0.85;
  const darkL = relativeLuminance(dark) ?? 0.02;
  const contrast = (a: number, b: number) => {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return (hi + 0.05) / (lo + 0.05);
  };
  const cLight = contrast(lightL, bgL);
  const cDark = contrast(darkL, bgL);
  // Light fills → dark text when it clearly wins; otherwise bright text.
  if (bgL >= 0.45 && cDark >= 4.5 && cDark >= cLight) return dark;
  if (cLight >= cDark) return light;
  return cDark >= 3 ? dark : light;
}

export function resolveWidgetColorId(
  color: WidgetColorId | undefined,
): WidgetColorId {
  return color && isWidgetColorId(color) ? color : DEFAULT_WIDGET_COLOR;
}

export function coerceWidgetBrightness(v: unknown): number | undefined {
  if (typeof v !== "number" || Number.isNaN(v)) return undefined;
  return Math.max(0, Math.min(1, v));
}
