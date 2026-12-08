// Bright cartoon StellarTimeLock sky behind Home and List detail (1.2.1).
// Static PNGs rendered from assets/source/bg-*.svg; no SVG runtime needed.
import React from "react";
import { Image, StyleSheet, View } from "react-native";

import { stlBright } from "@/src/theme";

const ART = {
  home: require("@/assets/images/stl/bg-home.png"),
  detail: require("@/assets/images/stl/bg-detail.png"),
} as const;

export function StlSpaceBackground({ variant }: { variant: keyof typeof ART }) {
  return (
    <View style={styles.fill} pointerEvents="none">
      <Image source={ART[variant]} style={styles.img} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: stlBright.sky },
  img: { width: "100%", height: "100%" },
});
