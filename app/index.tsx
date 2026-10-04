import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { resolveGateDestination, type GateDestination } from "@/src/auth/gate";
import { colors } from "@/src/theme";

export default function Index() {
  const [dest, setDest] = useState<GateDestination | null>(null);

  useEffect(() => {
    let cancelled = false;
    resolveGateDestination().then((next) => {
      if (!cancelled) setDest(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!dest) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.teal} size="large" />
      </View>
    );
  }

  return <Redirect href={dest} />;
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
