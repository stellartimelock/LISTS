// Cross-platform shadow helper.
// Avoids the deprecated `shadow*` style props on web (which warn about boxShadow)
// while preserving the native iOS shadow behaviour.

import { Platform, ViewStyle } from "react-native";

import { deepSpace } from "@/src/theme/presets";

export interface ShadowOpts {
  color?: string;
  opacity?: number;
  radius?: number;
  offsetX?: number;
  offsetY?: number;
  /** Android only — separate elevation value. */
  elevation?: number;
}

export function shadow({
  color = deepSpace.shadow,
  opacity = 0.3,
  radius = 12,
  offsetX = 0,
  offsetY = 6,
  elevation = 6,
}: ShadowOpts = {}): ViewStyle {
  if (Platform.OS === "web") {
    // boxShadow is the modern, non-deprecated equivalent on web.
    const rgba = toRgba(color, opacity);
    return {
      boxShadow: `${offsetX}px ${offsetY}px ${radius}px ${rgba}`,
    } as ViewStyle;
  }
  if (Platform.OS === "android") {
    return { elevation };
  }
  return {
    shadowColor: color,
    shadowOpacity: opacity,
    shadowRadius: radius,
    shadowOffset: { width: offsetX, height: offsetY },
  };
}

function toRgba(color: string, alpha: number): string {
  if (color.startsWith("rgb")) return color;
  if (color.startsWith("#") && (color.length === 7 || color.length === 4)) {
    const hex = color.length === 4
      ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
      : color;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}
