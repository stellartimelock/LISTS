// Theme tokens. Deep Space is the only palette (hex lives in presets.ts).
// Gold is the one primary accent. Teal is secondary and used sparingly.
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
