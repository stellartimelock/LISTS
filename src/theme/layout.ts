// Spacing, radii, typography — structural tokens (not color-theme-dependent).

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/**
 * Home-screen widget sizing tokens.
 *
 * Quick-action tiles use `quickActionHeight`. Grid packing uses `gridGap`
 * between every home-screen cell.
 */
export const widgetSizes = {
  /** Gap between grid cells / tiles on the home screen. */
  gridGap: 10,
  /** One quick action tile height (icon-only shortcut). */
  quickActionHeight: 48,
} as const;

export const typography = {
  // Native fallbacks — no custom font files required.
  // fontFamily comes from AppearanceProvider (Text defaultProps).
  title: { fontSize: 26, lineHeight: 32, fontWeight: "800" as const, letterSpacing: -0.3 },
  display: { fontWeight: "700" as const, letterSpacing: -0.5 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: "700" as const, letterSpacing: -0.2 },
  body: { fontSize: 20, lineHeight: 28, fontWeight: "400" as const },
  /** Secondary lines (counts, hints). Still large: 18sp. */
  meta: { fontSize: 18, lineHeight: 24, fontWeight: "500" as const },
  label: {
    fontSize: 20,
    fontWeight: "600" as const,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
  },
  mono: {
    fontVariant: ["tabular-nums" as const],
  },
};

/** Shared phone-width / safe-scroll shells. Screens fill the device, not a fixed canvas. */
export const phoneFit = {
  screen: { flex: 1, width: "100%" as const },
  scroll: { flex: 1, width: "100%" as const },
  fill: { flex: 1, width: "100%" as const },
};
