// StellarTimeLock wallet button floating over the bottom of Home and List detail (1.2.4).
// No separate strip: the space background runs edge to edge behind it. The black pill with its
// white outline is one button that opens the wallet's Google Play listing (house ad).
// Wallet package com.stellartimelock (MASTER_ALL wallet row; same link FILES uses).
import React, { useCallback } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { stlBright } from "@/src/theme";
import { PROMO_FLOAT_GAP } from "./promo-layout";

export const WALLET_PACKAGE = "com.stellartimelock";
export const WALLET_MARKET_URL = `market://details?id=${WALLET_PACKAGE}`;
export const WALLET_PLAY_URL = `https://play.google.com/store/apps/details?id=${WALLET_PACKAGE}`;
export const PROMO_PILL_TEXT = "StellarTimeLock wallet 🚀";
export async function openWalletListing(): Promise<void> {
  try {
    await Linking.openURL(WALLET_MARKET_URL);
  } catch {
    try {
      await Linking.openURL(WALLET_PLAY_URL);
    } catch {
      // Nothing else to try; the button stays put.
    }
  }
}

export function PromoBanner() {
  const insets = useSafeAreaInsets();
  const onPress = useCallback(() => void openWalletListing(), []);
  return (
    <View
      style={[styles.float, { bottom: insets.bottom + PROMO_FLOAT_GAP }]}
      pointerEvents="box-none"
    >
      <Pressable
        onPress={onPress}
        style={styles.pill}
        accessibilityRole="link"
        accessibilityLabel="StellarTimeLock wallet on Google Play"
        accessibilityHint="Opens the Play Store"
        testID="stl-promo-banner"
      >
        <Text style={styles.pillText} numberOfLines={1}>{PROMO_PILL_TEXT}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  float: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: PROMO_FLOAT_GAP,
  },
  pill: {
    minHeight: 48,
    maxWidth: "100%",
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: stlBright.pill,
    borderWidth: 2,
    borderColor: stlBright.pillText,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: stlBright.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  pillText: { color: stlBright.pillText, fontSize: 18, fontWeight: "800", letterSpacing: 0.2 },
});
