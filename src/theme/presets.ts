// App-wide color theme presets. Hex values live here only (token source).
// Components must consume tokens via `@/src/theme` — never hardcode hex.

export type ColorTokens = {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceHighlight: string;
  /** White paper for the document editor canvas. */
  canvas: string;

  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  /** High-contrast text for solid accent fills (CTAs, swatches). */
  textOnAccent: string;
  /** Dark text for light accent fills. */
  textOnAccentInverse: string;

  teal: string;
  tealMuted: string;
  gold: string;
  goldMuted: string;

  danger: string;
  dangerMuted: string;
  dangerOutline: string;
  success: string;
  successMuted: string;
  warning: string;

  border: string;
  borderSubtle: string;
  borderActive: string;

  trackOff: string;
  thumbOn: string;

  bg: {
    primary: string;
    elevated: string;
  };
  accent: {
    primary: string;
    secondary: string;
  };
  palette: {
    text: {
      primary: string;
      secondary: string;
      tertiary: string;
    };
    status: {
      success: string;
      error: string;
    };
  };

  /** Full-screen dim behind sheets. */
  scrim: string;
  /** Floating plate (control pad). */
  overlay: string;
  /** Platform shadow tint. */
  shadow: string;
  /** Muted chip fill derived from text tertiary. */
  inactive: string;
  inactiveText: string;
};

/** Deep Space — dark field, starlight, and stellar gold. */
export const deepSpace: ColorTokens = {
  background: "#07060F",
  surface: "#12101A",
  surfaceElevated: "#1C1826",
  surfaceHighlight: "#2A2438",
  canvas: "#FFFFFF",

  text: "#F6F1E7",
  textSecondary: "#C9C0B2",
  textTertiary: "#8E867A",
  textInverse: "#1A1408",
  textOnAccent: "#F6F1E7",
  textOnAccentInverse: "#1A1408",

  teal: "#7EC8E3",
  tealMuted: "rgba(126, 200, 227, 0.16)",
  gold: "#E8C56A",
  goldMuted: "rgba(232, 197, 106, 0.18)",

  danger: "#F07167",
  dangerMuted: "rgba(240, 113, 103, 0.18)",
  dangerOutline: "rgba(240, 113, 103, 0.55)",
  success: "#3DDC97",
  successMuted: "rgba(61, 220, 151, 0.16)",
  warning: "#F0A35E",

  border: "#342E40",
  borderSubtle: "rgba(232, 197, 106, 0.16)",
  borderActive: "#E8C56A",

  trackOff: "#2A2636",
  thumbOn: "#F6F1E7",

  bg: {
    primary: "#07060F",
    elevated: "#1C1826",
  },
  accent: {
    primary: "#E8C56A",
    secondary: "#7E92FF",
  },
  palette: {
    text: {
      primary: "#F6F1E7",
      secondary: "#C9C0B2",
      tertiary: "#8E867A",
    },
    status: {
      success: "#3DDC97",
      error: "#F07167",
    },
  },

  scrim: "rgba(7, 6, 15, 0.78)",
  overlay: "rgba(18, 16, 26, 0.94)",
  shadow: "#000000",
  inactive: "rgba(142, 134, 122, 0.28)",
  inactiveText: "rgba(142, 134, 122, 0.55)",
};

/**
 * StellarTimeLock bright cartoon space look (1.2.1, Theme design approved by Isaac Dec 7 2026).
 * Used only on Home and List detail, over the sky art in assets/images/stl/.
 * Other screens stay on Deep Space above.
 */
export const stlBright = {
  ink: "#2A1466",
  card: "rgba(29, 17, 80, 0.95)",
  glyph: "#3B2A8A",
  line: "rgba(255, 255, 255, 0.22)",
  text: "#FFF8E7",
  text2: "#DAD3F5",
  text3: "#B3A9E0",
  /** Muted gold since 1.2.3 (was bright #F5C842): gear/back circles, New list, filter dropdown, + button. */
  gold: "#CDB069",
  goldWash: "rgba(245, 200, 66, 0.10)",
  teal: "#7EE0F2",
  /** Strip under the banner (system nav area). */
  navStrip: "#12082E",
  /** Fallback sky colour under the art while it loads. */
  sky: "#7A5CF8",
  pill: "#000000",
  pillText: "#FFFFFF",
  /** Brighter kind outlines so they read on the bright sky. Keys are ListKind. */
  kind: {
    checklist: "#46E6A0",
    packing: "#7EE0F2",
    ranked: "#F5C842",
    numbered: "#C4B0FF",
    simple: "#DAD3F5",
    numbers: "#C4B0FF",
  } as Record<string, string>,
  /** Per-template outline overrides (Theme mockup). Keys are TemplateId. */
  template: {
    watch: "#FF9EC7",
  } as Record<string, string>,
} as const;
