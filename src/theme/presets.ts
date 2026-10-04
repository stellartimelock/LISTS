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
    /** Extra widget-swatch bases (theme tokens). */
    widget: {
      violet: string;
      magenta: string;
      orange: string;
      mint: string;
      rose: string;
      slate: string;
      azure: string;
      lime: string;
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
    widget: {
      violet: "#A78BFA",
      magenta: "#E879B9",
      orange: "#F0A35E",
      mint: "#3DDCB4",
      rose: "#E8889A",
      slate: "#8E98AB",
      azure: "#7EC8E3",
      lime: "#B6E36A",
    },
  },

  scrim: "rgba(7, 6, 15, 0.78)",
  overlay: "rgba(18, 16, 26, 0.94)",
  shadow: "#000000",
  inactive: "rgba(142, 134, 122, 0.28)",
  inactiveText: "rgba(142, 134, 122, 0.55)",
};
