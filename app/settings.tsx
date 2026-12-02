import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { storeDerivedKey } from "@/src/auth/keystore-unlock";
import { isStellarTimeLockInstalled, pickSecretFromStellarTimeLock } from "@/src/auth/pick-wallet-key";
import { SeedField } from "@/src/auth/SeedField";
import { clearSessionSeed, setSessionSeed } from "@/src/auth/seed-memory";
import { getLockPolicy, setLockPolicy } from "@/src/auth/session-runtime";
import { LOCK_POLICY_KEY, serializeLockPolicy, type LockMode } from "@/src/auth/session-lock";
import { isValidSecretSeed } from "@/src/auth/stellar-secret";
import { Branding } from "@/src/branding";
import {
  formatAddedMessage,
  IMPORT_LISTS_INITIAL_FOLDER,
  LISTS_STORAGE_KEY,
  mergeImportedLists,
  parseStellarListsJson,
} from "@/src/lists/import-lists";
import type { UserList } from "@/src/lists/model";
import { androidKeystorePort, deleteWrappedKey, pickOpenDocument } from "@/src/native/session-keep";
import { adoptFolder, getSaveState } from "@/src/save/controller";
import { labelForFolderUri, pickFolder } from "@/src/save/folder";
import { SUGGESTED_SAVE_FOLDER } from "@/src/save/folder-permission";
import { colors, radii, spacing } from "@/src/theme";
import { flushStorage, reloadStorage, setItemNow, storage } from "@/src/utils/storage";
import * as FileSystem from "expo-file-system/legacy";

// ── Other apps ────────────────────────────────────────────────────────────────
const OTHER_APPS: { name: string; tagline: string; emoji: string }[] = [
  { name: "FlipSend", tagline: "Send files between devices.", emoji: "📤" },
  { name: "Sourceify", tagline: "Source content fast.", emoji: "🔎" },
  { name: "Naturally", tagline: "Habit tracking, simply.", emoji: "🌿" },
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
  const [lockMode, setLockMode] = useState<LockMode>(getLockPolicy().mode);
  const [importBusy, setImportBusy] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    const saved = getSaveState();
    if (saved.folderUri) setFolderLabel(labelForFolderUri(saved.folderUri));
    setLockMode(getLockPolicy().mode);
  }, []);

  const version =
    Constants.expoConfig?.version ?? (Constants as { manifest?: { version?: string } }).manifest?.version ?? "—";

  const changeFolder = async () => {
    setFolderBusy(true);
    setFolderMsg(null);
    try {
      const uri = await pickFolder();
      if (!uri) { setFolderMsg("No folder chosen."); return; }
      await flushStorage();
      await adoptFolder(uri);
      await reloadStorage();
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

  const applySeed = async (seed: string) => {
    setSessionSeed(seed);
    try {
      const stored = await storeDerivedKey(seed, androidKeystorePort());
      setSeedMsg(stored === "skipped" ? "Key updated. Fingerprint unlock was not saved." : "Key updated.");
    } catch (e) {
      setSeedMsg(e instanceof Error ? e.message : "Key updated. Couldn't save a fingerprint unlock.");
    }
    setShowSeedEntry(false);
    setSeedInput("");
    setPhraseInput("");
  };

  const importLists = async () => {
    setImportBusy(true);
    setImportMsg(null);
    try {
      const uri = await pickOpenDocument(IMPORT_LISTS_INITIAL_FOLDER);
      if (!uri) return;
      const raw = await FileSystem.readAsStringAsync(uri);
      const parsed = parseStellarListsJson(raw);
      if (!parsed.ok) {
        setImportMsg(parsed.message);
        return;
      }
      const current = (await storage.getItem<UserList[]>(LISTS_STORAGE_KEY, [])) ?? [];
      const existing = Array.isArray(current) ? current : [];
      const merged = mergeImportedLists(existing, parsed.lists);
      if (merged.addedLists === 0) {
        setImportMsg(formatAddedMessage(0, 0));
        return;
      }
      await setItemNow(LISTS_STORAGE_KEY, merged.lists);
      setImportMsg(formatAddedMessage(merged.addedLists, merged.addedItems));
    } catch (e) {
      setImportMsg(e instanceof Error ? e.message : "Couldn't import lists.");
    } finally {
      setImportBusy(false);
    }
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

  const chooseLock = async (mode: LockMode) => {
    setLockMode(mode);
    setLockPolicy(mode);
    await AsyncStorage.setItem(LOCK_POLICY_KEY, serializeLockPolicy(mode));
  };

  const signOut = () => {
    clearSessionSeed();
    void deleteWrappedKey();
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lists</Text>
          {importMsg ? (
            <Text style={[styles.meta, { color: importMsg.startsWith("Added ") ? colors.success : colors.gold }]}>
              {importMsg}
            </Text>
          ) : null}
          <Pressable
            onPress={() => void importLists()}
            disabled={importBusy}
            style={styles.rowBtn}
            testID="settings-import-lists"
          >
            {importBusy ? <ActivityIndicator color={colors.teal} size="small" /> : <Feather name="download" size={20} color={colors.teal} />}
            <Text style={styles.rowBtnText}>Import lists</Text>
          </Pressable>
        </View>

        {/* Save folder */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Save folder</Text>
          {folderLabel ? <Text style={styles.meta}>{folderLabel}</Text> : null}
          <Text style={styles.meta}>Mega List saves to {SUGGESTED_SAVE_FOLDER}/Lists. Old folders are only read, never changed.</Text>
          {folderMsg ? (
            <Text style={[styles.meta, { color: folderMsg === "Folder updated." ? colors.success : colors.gold }]}>
              {folderMsg}
            </Text>
          ) : null}
          <Pressable onPress={() => void changeFolder()} disabled={folderBusy} style={styles.rowBtn}>
            {folderBusy ? <ActivityIndicator color={colors.teal} size="small" /> : <Feather name="folder" size={20} color={colors.teal} />}
            <Text style={styles.rowBtnText}>Change save folder</Text>
          </Pressable>
        </View>

        {/* Seed */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stellar key</Text>
          <Text style={styles.body}>
            The seed is never saved. Re-enter it here to replace the keystore-wrapped derived key.
          </Text>
          {seedMsg ? (
            <Text style={[styles.meta, { color: seedMsg === "Key updated." ? colors.success : colors.gold }]}>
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
                  <SeedField
                    value={seedInput}
                    onChangeText={setSeedInput}
                    placeholder="S… (56 chars)"
                    placeholderTextColor={colors.textTertiary}
                    style={styles.field}
                    testID="settings-seed-input"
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
                  {seedBusy === "wallet" ? <ActivityIndicator color={colors.teal} size="small" /> : <Feather name="external-link" size={20} color={colors.teal} />}
                  <Text style={styles.rowBtnText}>From StellarTimeLock</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => setShowSeedEntry(false)} style={styles.linkBtn}>
                <Text style={styles.linkText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => void openSeedEntry()} style={styles.rowBtn}>
              <Feather name="key" size={20} color={colors.teal} />
              <Text style={styles.rowBtnText}>Re-enter / replace key</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stay unlocked</Text>
          <Text style={styles.body}>
            While Mega List is open the key stays in memory. After you leave, ask again on the option you pick.
          </Text>
          <Pressable onPress={() => void chooseLock("timeout")} style={styles.rowBtn} testID="settings-lock-timeout">
            <Feather name={lockMode === "timeout" ? "check-circle" : "circle"} size={20} color={colors.teal} />
            <Text style={styles.rowBtnText}>15 minutes in background</Text>
          </Pressable>
          <Pressable onPress={() => void chooseLock("until-lock")} style={styles.rowBtn} testID="settings-lock-until">
            <Feather name={lockMode === "until-lock" ? "check-circle" : "circle"} size={20} color={colors.teal} />
            <Text style={styles.rowBtnText}>Until the phone locks</Text>
          </Pressable>
        </View>

        {/* Other apps */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Other apps by this developer</Text>
          {OTHER_APPS.map((app) => (
            <View key={app.name} style={styles.appRow}>
              <Text style={styles.appEmoji}>{app.emoji}</Text>
              <View style={styles.appInfo}>
                <Text style={styles.appName}>{app.name}</Text>
                <Text style={styles.appTagline}>{app.tagline}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* App version */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.body}>{Branding.BYLINE}</Text>
          <Text style={styles.body}>Mega List v{version}</Text>
          <Text style={styles.meta}>com.stellartimelock.lists</Text>
        </View>

        {/* Sign out */}
        <Pressable onPress={signOut} style={styles.dangerBtn}>
          <Feather name="log-out" size={20} color={colors.danger} />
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
  heading: { color: colors.text, fontSize: 26, fontWeight: "800" },

  section: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: "700" },
  body: { color: colors.textSecondary, fontSize: 20, lineHeight: 28 },
  meta: { color: colors.textTertiary, fontSize: 18 },

  rowBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  rowBtnText: { color: colors.teal, fontSize: 20, fontWeight: "600" },

  seedEntry: { gap: 10 },
  tabs: { flexDirection: "row", borderRadius: radii.md, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: 9, alignItems: "center", backgroundColor: colors.surface },
  tabOn: { backgroundColor: colors.teal },
  tabText: { color: colors.textTertiary, fontSize: 18, fontWeight: "600" },
  tabTextOn: { color: colors.textInverse },

  field: {
    width: "100%",
    color: colors.text,
    fontSize: 20,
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
  btnText: { color: colors.textInverse, fontSize: 20, fontWeight: "700" },
  btnDisabled: { opacity: 0.4 },

  linkBtn: { alignItems: "center", paddingVertical: 6 },
  linkText: { color: colors.textTertiary, fontSize: 18 },

  appRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: colors.borderSubtle,
  },
  appEmoji: { fontSize: 26 },
  appInfo: { flex: 1 },
  appName: { color: colors.text, fontSize: 20, fontWeight: "700" },
  appTagline: { color: colors.textTertiary, fontSize: 18 },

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
  dangerText: { color: colors.danger, fontSize: 20, fontWeight: "700" },
});
