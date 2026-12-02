import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionLifecycle } from "@/src/auth/SessionLifecycle";
import { LOCK_POLICY_KEY } from "@/src/auth/session-lock";
import { applyStoredLockPolicy } from "@/src/auth/session-runtime";
import { ToastProvider } from "@/src/components/Toast";
import { useIconFonts } from "@/src/hooks/use-icon-fonts";
import "@/src/boot-config";
import { bootSave, shouldOfferRelocate } from "@/src/save/controller";
import { holdStorage, hydrateStorage } from "@/src/utils/storage";
import { AppearanceProvider, colors } from "@/src/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useIconFonts();
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    let alive = true;
    bootSave()
      .then(async () => {
        // An older folder waits for the one-time relocate answer before loading.
        if (await shouldOfferRelocate()) holdStorage(true);
      })
      .then(() => hydrateStorage())
      .then(() => AsyncStorage.getItem(LOCK_POLICY_KEY))
      .then((policy) => {
        applyStoredLockPolicy(policy);
      })
      .finally(() => {
        if (alive) setBooted(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error]);

  if (!loaded && !error) return null;
  if (!booted) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <AppearanceProvider>
            <ToastProvider>
              <View style={{ flex: 1, backgroundColor: colors.background }}>
                <StatusBar style="light" />
                <SessionLifecycle />
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.background },
                    animation: "fade",
                  }}
                >
                  <Stack.Screen name="index" />
                  <Stack.Screen name="save-setup" />
                  <Stack.Screen name="(app)" />
                  <Stack.Screen name="settings" />
                </Stack>
              </View>
            </ToastProvider>
          </AppearanceProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
