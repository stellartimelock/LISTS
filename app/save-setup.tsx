import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SeedFillActions } from "@/src/auth/SeedFillActions";
import { setSessionSeed } from "@/src/auth/seed-memory";
import { adoptFolder } from "@/src/save/controller";
import { labelForFolderUri, pickFolder } from "@/src/save/folder";
import { hydrateStorage } from "@/src/utils/storage";
import { colors, radii, spacing } from "@/src/theme";

export default function SaveSetupScreen() {
  const router = useRouter();
  const [folderLabel, setFolderLabel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    setBusy(true);
    setError(null);
    try {
      const uri = await pickFolder();
      if (!uri) {
        setError("Pick the StellarTimeLock folder so this app can write under OS.");
        return;
      }
      await adoptFolder(uri);
      await hydrateStorage();
      setFolderLabel(labelForFolderUri(uri));
      router.replace("/(app)");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <Feather name="folder" size={36} color={colors.teal} />
      <Text style={styles.title}>Where should this app save?</Text>
      <Text style={styles.body}>
        Choose the shared StellarTimeLock folder. Saves go under OS / this app / type, with a temp
        file then a rename so a half-written file is not kept.
      </Text>
      {folderLabel ? <Text style={styles.meta}>{folderLabel}</Text> : null}
      <Pressable
        onPress={() => void choose()}
        disabled={busy}
        style={styles.btn}
        testID="save-setup-choose"
      >
        <Text style={styles.btnText}>{busy ? "Opening…" : "Choose a folder"}</Text>
      </Pressable>
      <Text style={styles.seedTitle}>Key from the wallet</Text>
      <Text style={styles.body}>
        The seed stays in memory only. Keys come from that seed. Nothing is written to a new
        keystore.
      </Text>
      <SeedFillActions
        onSeed={(seed) => {
          setSessionSeed(seed);
        }}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: "800" },
  body: { color: colors.textSecondary, fontSize: 20, lineHeight: 28 },
  meta: { color: colors.teal, fontSize: 16 },
  seedTitle: { color: colors.text, fontSize: 20, fontWeight: "700", marginTop: spacing.md },
  btn: {
    backgroundColor: colors.teal,
    borderRadius: radii.lg,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnText: { color: colors.textInverse, fontSize: 20, fontWeight: "700" },
  error: { color: colors.danger, fontSize: 18 },
});
