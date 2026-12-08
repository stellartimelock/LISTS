// StellarTimeLock wallet banner pinned at the bottom of Home and List detail (1.2.1).
// The whole strip is one button that opens the wallet's Google Play listing.
// Wallet package com.stellartimelock (MASTER_ALL wallet row; same link FILES uses).
import React, { useCallback } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { stlBright } from "@/src/theme";

export const WALLET_PACKAGE = "com.stellartimelock";
export const WALLET_MARKET_URL = `market://details?id=${WALLET_PACKAGE}`;
export const WALLET_PLAY_URL = `https://play.google.com/store/apps/details?id=${WALLET_PACKAGE}`;
export const PROMO_PILL_TEXT = "StellarTimeLock wallet 🚀";
export const PROMO_BANNER_HEIGHT = 80;

export async function openWalletListing(): Promise<void> {
  try {
    await Linking.openURL(WALLET_MARKET_URL);
  } catch {
    try {
      await Linking.openURL(WALLET_PLAY_URL);
    } catch {
      // Nothing else to try; the banner stays put.
    }
  }
}

export function PromoBanner() {
  const insets = useSafeAreaInsets();
  const onPress = useCallback(() => void openWalletListing(), []);
  return (
    <Pressable
      onPress={onPress}
      style={[styles.wrap, { paddingBottom: insets.bottom }]}
      accessibilityRole="link"
      accessibilityLabel="StellarTimeLock wallet on Google Play"
      accessibilityHint="Opens the Play Store"
      testID="stl-promo-banner"
    >
      <View style={styles.strip}>
        <Image source={require("@/assets/images/stl/stl-banner.png")} style={styles.art} resizeMode="stretch" />
        <View style={styles.pill}>
          <Text style={styles.pillText} numberOfLines={1}>{PROMO_PILL_TEXT}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", backgroundColor: stlBright.navStrip },
  strip: {
    width: "100%",
    height: PROMO_BANNER_HEIGHT,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderColor: stlBright.ink,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  art: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" },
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
    elevation: 3,
  },
  pillText: { color: stlBright.pillText, fontSize: 18, fontWeight: "800", letterSpacing: 0.2 },
});
