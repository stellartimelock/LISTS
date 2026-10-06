import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { mnemonicToStellarSeed } from "@/src/auth/bip39";
import { isStellarTimeLockInstalled, pickSecretFromStellarTimeLock } from "@/src/auth/pick-wallet-key";
import { clearSessionSeed, setSessionSeed } from "@/src/auth/seed-memory";
import { isValidSecretSeed } from "@/src/auth/stellar-secret";
import { adoptFolder } from "@/src/save/controller";
import { labelForFolderUri, pickFolder } from "@/src/save/folder";
import { colors, radii, spacing } from "@/src/theme";
import { hydrateStorage } from "@/src/utils/storage";

// ── Other apps ────────────────────────────────────────────────────────────────
// URLs come from STL_CORE/MASTER_ALL.md. Placeholders used until confirmed.
const OTHER_APPS: { name: string; tagline: string; emoji: string; url: string }[] = [
  { name: "FlipSend", tagline: "Send files between devices.", emoji: "📤", url: "https://stellartimelock.com/flipsend" },
  { name: "Sourceify", tagline: "Source content fast.", emoji: "🔎", url: "https://stellartimelock.com/sourceify" },
  { name: "Naturally", tagline: "Habit tracking, simply.", emoji: "🌿", url: "https://stellartimelock.com/naturally" },
];

type SeedTab = "seed" | "phrase";

export default function SettingsScreen() {
  const router = useRouter();

  // --- Folder ---
  const [folderLabel, setFolderLabel] = useState<string | null>(null);
  const [folderBusy, setFolderBusy] = useState(false);
  const [folderMsg, setFolderMsg] = useState<string | null>(null);

  // --- Seed ---
  const [showSeedEntry, setShowSeedEntry] = useState(false);
  const [seedTab, setSeedTab] = useState<SeedTab>("seed");
  const [seedInput, setSeedInput] = useState("");
  const [phraseInput, setPhraseInput] = useState("");
  const [seedBusy, setSeedBusy] = useState<"wallet" | "derive" | null>(null);
  const [seedMsg, setSeedMsg] = useState<string | null>(null);
  const [walletInstalled, setWalletInstalled] = useState<boolean | null>(null);

  const version =
    Constants.expoConfig?.version ?? (Constants as { manifest?: { version?: string } }).manifest?.version ?? "—";

  const changeFolder = async () => {
    setFolderBusy(true);
    setFolderMsg(null);
    try {
      const uri = await pickFolder();
      if (!uri) { setFolderMsg("No folder chosen."); return; }
      await adoptFolder(uri);
      await hydrateStorage();
      setFolderLabel(labelForFolderUri(uri));
      setFolderMsg("Folder updated.");
    } catch (e) {
      setFolderMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setFolderBusy(false);
    }
  };

  const openSeedEntry = async () => {
    const installed = await isStellarTimeLockInstalled();
    setWalletInstalled(installed);
    setShowSeedEntry(true);
    setSeedMsg(null);
  };

  const applySeed = (seed: string) => {
    setSessionSeed(seed);
    setSeedMsg("Key updated.");
    setShowSeedEntry(false);
    setSeedInput("");
    setPhraseInput("");
  };

  const enterSeed = () => {
    setSeedMsg(null);
    const s = seedInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!isValidSecretSeed(s)) { setSeedMsg("Invalid Stellar seed (S…, 56 chars)."); return; }
    applySeed(s);
  };

  const enterPhrase = async () => {
    setSeedMsg(null);
    setSeedBusy("derive");
    try {
      const normalized = phraseInput.trim().toLowerCase().replace(/\s+/g, " ");
      const wc = normalized.split(" ").length;
      if (wc !== 12 && wc !== 24) { setSeedMsg(`Need 12 or 24 words (got ${wc}).`); return; }
      const seed = await mnemonicToStellarSeed(normalized);
      applySeed(seed);
    } catch (e) {
      setSeedMsg(e instanceof Error ? e.message : "Couldn't derive key.");
    } finally {
      setSeedBusy(null);
    }
  };

  const fromWallet = async () => {
    setSeedMsg(null);
    setSeedBusy("wallet");
    try {
      const result = await pickSecretFromStellarTimeLock();
      if (result.status === "ok") { applySeed(result.secretSeed); return; }
      if (result.status === "error") setSeedMsg(result.message);
    } finally {
      setSeedBusy(null);
    }
  };

  const signOut = () => {
    clearSessionSeed();
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.heading}>Settings</Text>
        </View>

        {/* Save folder */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Save folder</Text>
          {folderLabel ? <Text style={styles.meta}>{folderLabel}</Text> : null}
          {folderMsg ? (
            <Text style={[styles.meta, { color: folderMsg.startsWith("F") || folderMsg.startsWith("No") ? colors.danger : colors.success }]}>
              {folderMsg}
            </Text>
          ) : null}
          <Pressable onPress={() => void changeFolder()} disabled={folderBusy} style={styles.rowBtn}>
            {folderBusy ? <ActivityIndicator color={colors.teal} size="small" /> : <Feather name="folder" size={16} color={colors.teal} />}
            <Text style={styles.rowBtnText}>Change save folder</Text>
          </Pressable>
        </View>

        {/* Seed */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stellar key</Text>
          <Text style={styles.body}>The key stays in memory only. Re-enter it here to replace it.</Text>
          {seedMsg ? (
            <Text style={[styles.meta, { color: seedMsg === "Key updated." ? colors.success : colors.danger }]}>
              {seedMsg}
            </Text>
          ) : null}
          {showSeedEntry ? (
            <View style={styles.seedEntry}>
              <View style={styles.tabs}>
                {(["seed", "phrase"] as SeedTab[]).map((t) => (
                  <Pressable key={t} style={[styles.tab, seedTab === t && styles.tabOn]} onPress={() => setSeedTab(t)}>
                    <Text style={[styles.tabText, seedTab === t && styles.tabTextOn]}>
                      {t === "seed" ? "S… seed" : "Recovery phrase"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {seedTab === "seed" ? (
                <>
                  <TextInput
                    value={seedInput}
                    onChangeText={setSeedInput}
                    placeholder="S… (56 chars)"
                    placeholderTextColor={colors.textTertiary}
                    style={styles.field}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                  <Pressable onPress={enterSeed} disabled={!seedInput.trim() || !!seedBusy} style={[styles.btn, (!seedInput.trim() || !!seedBusy) && styles.btnDisabled]}>
                    <Text style={styles.btnText}>Use this seed</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <TextInput
                    value={phraseInput}
                    onChangeText={setPhraseInput}
                    placeholder="word1 word2 … (12 or 24 words)"
                    placeholderTextColor={colors.textTertiary}
                    style={[styles.field, styles.fieldTall]}
                    multiline
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable onPress={() => void enterPhrase()} disabled={!phraseInput.trim() || seedBusy === "derive"} style={[styles.btn, (!phraseInput.trim() || seedBusy === "derive") && styles.btnDisabled]}>
                    {seedBusy === "derive" ? <ActivityIndicator color={colors.textInverse} /> : <Text style={styles.btnText}>Derive key from phrase</Text>}
                  </Pressable>
                </>
              )}
              {walletInstalled ? (
                <Pressable onPress={() => void fromWallet()} disabled={!!seedBusy} style={[styles.rowBtn, !!seedBusy && styles.btnDisabled]}>
                  {seedBusy === "wallet" ? <ActivityIndicator color={colors.teal} size="small" /> : <Feather name="external-link" size={16} color={colors.teal} />}
                  <Text style={styles.rowBtnText}>From StellarTimeLock wallet</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => setShowSeedEntry(false)} style={styles.linkBtn}>
                <Text style={styles.linkText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => void openSeedEntry()} style={styles.rowBtn}>
              <Feather name="key" size={16} color={colors.teal} />
              <Text style={styles.rowBtnText}>Re-enter / replace key</Text>
            </Pressable>
          )}
        </View>

        {/* Other apps */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Other apps by this developer</Text>
          {OTHER_APPS.map((app) => (
            <Pressable key={app.name} onPress={() => void Linking.openURL(app.url)} style={styles.appRow}>
              <Text style={styles.appEmoji}>{app.emoji}</Text>
              <View style={styles.appInfo}>
                <Text style={styles.appName}>{app.name}</Text>
                <Text style={styles.appTagline}>{app.tagline}</Text>
              </View>
              <Feather name="external-link" size={14} color={colors.textTertiary} />
            </Pressable>
          ))}
        </View>

        {/* App version */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.body}>Lists v{version}</Text>
          <Text style={styles.meta}>com.stellartimelock.lists</Text>
        </View>

        {/* Sign out */}
        <Pressable onPress={signOut} style={styles.dangerBtn}>
          <Feather name="log-out" size={16} color={colors.danger} />
          <Text style={styles.dangerText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%", backgroundColor: colors.background },
  scroll: { flex: 1, width: "100%" },
  content: { width: "100%", flexGrow: 1, padding: spacing.md, gap: spacing.md },

  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  backBtn: { padding: 4 },
  heading: { color: colors.text, fontSize: 22, fontWeight: "800" },

  section: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  body: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
  meta: { color: colors.textTertiary, fontSize: 14 },

  rowBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  rowBtnText: { color: colors.teal, fontSize: 16, fontWeight: "600" },

  seedEntry: { gap: 10 },
  tabs: { flexDirection: "row", borderRadius: radii.md, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: 9, alignItems: "center", backgroundColor: colors.surface },
  tabOn: { backgroundColor: colors.teal },
  tabText: { color: colors.textTertiary, fontSize: 14, fontWeight: "600" },
  tabTextOn: { color: colors.textInverse },

  field: {
    width: "100%",
    color: colors.text,
    fontSize: 15,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  fieldTall: { minHeight: 80, textAlignVertical: "top" },

  btn: {
    width: "100%",
    backgroundColor: colors.teal,
    borderRadius: radii.lg,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnText: { color: colors.textInverse, fontSize: 15, fontWeight: "700" },
  btnDisabled: { opacity: 0.4 },

  linkBtn: { alignItems: "center", paddingVertical: 6 },
  linkText: { color: colors.textTertiary, fontSize: 14 },

  appRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: colors.borderSubtle,
  },
  appEmoji: { fontSize: 22 },
  appInfo: { flex: 1 },
  appName: { color: colors.text, fontSize: 16, fontWeight: "700" },
  appTagline: { color: colors.textTertiary, fontSize: 14 },

  dangerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.dangerOutline,
  },
  dangerText: { color: colors.danger, fontSize: 16, fontWeight: "700" },
});
