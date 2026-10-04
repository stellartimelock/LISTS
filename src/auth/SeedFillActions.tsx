// Fills a masked secret-seed field from the StellarTimeLock wallet or the
// clipboard. The value is handed to the parent field and is not kept here.

import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import {
  isStellarTimeLockInstalled,
  pasteSeedFromClipboard,
  pickSecretFromStellarTimeLock,
} from "@/src/auth/pick-wallet-key";
import { colors, radii, spacing } from "@/src/theme";

type Props = {
  onSeed: (secretSeed: string) => void;
  disabled?: boolean;
  testID?: string;
};

export function SeedFillActions({ onSeed, disabled, testID = "seed-fill" }: Props) {
  const [walletInstalled, setWalletInstalled] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<"wallet" | "paste" | null>(null);

  useEffect(() => {
    let live = true;
    void isStellarTimeLockInstalled().then((installed) => {
      if (live) setWalletInstalled(installed);
    });
    return () => {
      live = false;
    };
  }, []);

  const fromWallet = () => {
    if (busy || disabled) return;
    setNote(null);
    setBusy("wallet");
    void pickSecretFromStellarTimeLock().then((result) => {
      setBusy(null);
      if (result.status === "ok") {
        onSeed(result.secretSeed);
        return;
      }
      if (result.status === "error") setNote(result.message);
    });
  };

  const fromClipboard = () => {
    if (busy || disabled) return;
    setNote(null);
    setBusy("paste");
    void pasteSeedFromClipboard().then((result) => {
      setBusy(null);
      if (result.status === "ok") {
        onSeed(result.secretSeed);
        return;
      }
      if (result.status === "empty") setNote("Clipboard is empty.");
      if (result.status === "error") setNote(result.message);
    });
  };

  return (
    <View style={styles.wrap}>
      {walletInstalled ? (
        <TouchableOpacity
          style={[styles.btn, (busy || disabled) && styles.disabled]}
          onPress={fromWallet}
          disabled={!!busy || disabled}
          accessibilityRole="button"
          testID={`${testID}-from-stellartimelock`}
        >
          {busy === "wallet" ? (
            <ActivityIndicator color={colors.teal} />
          ) : (
            <Text style={styles.text}>From StellarTimeLock</Text>
          )}
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        style={[styles.btn, (busy || disabled) && styles.disabled]}
        onPress={fromClipboard}
        disabled={!!busy || disabled}
        accessibilityRole="button"
        testID={`${testID}-paste`}
      >
        {busy === "paste" ? (
          <ActivityIndicator color={colors.teal} />
        ) : (
          <Text style={styles.text}>Paste from clipboard</Text>
        )}
      </TouchableOpacity>
      {note ? (
        <Text style={styles.note} testID={`${testID}-note`}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%" },
  btn: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tealMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.teal,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  disabled: { opacity: 0.45 },
  text: { color: colors.teal, fontSize: 20, fontWeight: "700", textAlign: "center", flexShrink: 1 },
  note: { color: colors.textSecondary, fontSize: 20, marginTop: spacing.sm, lineHeight: 28, flexShrink: 1 },
});
