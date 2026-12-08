import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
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

import { mnemonicToStellarSeed } from "@/src/auth/bip39";
import { unlockWithStoredKey } from "@/src/auth/keystore-unlock";
import { expoSha512, secureSessionPort } from "@/src/auth/session-port";
import { isSignedIn, signInWithRawKey, signInWithSeed } from "@/src/auth/session-store";
import { isStellarTimeLockInstalled, pickSecretFromStellarTimeLock } from "@/src/auth/pick-wallet-key";
import { SeedField } from "@/src/auth/SeedField";
import { clearSessionSeed, getDerivedKey } from "@/src/auth/seed-memory";
import { generateSecretSeed, isValidSecretSeed } from "@/src/auth/stellar-secret";
import { Branding } from "@/src/branding";
import { useToast } from "@/src/components/Toast";
import { androidKeystorePort, deleteWrappedKey, hasWrappedKey } from "@/src/native/session-keep";
import { adoptFolder, declineRelocate, getSaveState, shouldOfferRelocate } from "@/src/save/controller";
import { labelForFolderUri, pickFolder } from "@/src/save/folder";
import { SUGGESTED_SAVE_FOLDER } from "@/src/save/folder-permission";
import { colors, radii, spacing } from "@/src/theme";
import { LISTS_APP_FOLDER } from "@/src/lists/save-config";
import { flushStorage, holdStorage, reloadStorage } from "@/src/utils/storage";

type SeedTab = "seed" | "phrase";
type Step = "folder" | "key";

export default function SaveSetupScreen() {
  const router = useRouter();
  const toast = useToast();
  const autoBioRef = useRef(false);

  // --- Step ---
  const [step, setStep] = useState<Step>("folder");

  // --- Folder step ---
  const [folderUri, setFolderUri] = useState<string | null>(null);
  const [folderLabel, setFolderLabel] = useState<string | null>(null);
  const [folderBusy, setFolderBusy] = useState(false);
  const [folderError, setFolderError] = useState<string | null>(null);
  /** One-time offer: the kept folder is an older pick (STL_CORE relocateOffer). */
  const [relocate, setRelocate] = useState(false);

  // --- Key step ---
  const [tab, setTab] = useState<SeedTab>("seed");
  const [seedInput, setSeedInput] = useState("");
  const [phraseInput, setPhraseInput] = useState("");
  const [keyError, setKeyError] = useState<string | null>(null);
  const [keyBusy, setKeyBusy] = useState<"wallet" | "derive" | "generate" | null>(null);
  const [walletInstalled, setWalletInstalled] = useState<boolean | null>(null);
  const [generatedSeed, setGeneratedSeed] = useState<string | null>(null);
  const [seedConfirmed, setSeedConfirmed] = useState(false);
  const [booted, setBooted] = useState(false);
  const [canBiometric, setCanBiometric] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const installed = await isStellarTimeLockInstalled();
      if (!live) return;
      setWalletInstalled(installed);
      const saved = getSaveState();
      if (saved.phase === "ready" && saved.folderUri && (await shouldOfferRelocate())) {
        if (!live) return;
        setRelocate(true);
        setFolderLabel(labelForFolderUri(saved.folderUri));
      } else if (saved.phase === "ready" && saved.folderUri) {
        // Already signed in on this phone: no key prompt.
        if (isSignedIn()) {
          router.replace("/(app)");
          return;
        }
        setFolderUri(saved.folderUri);
        setFolderLabel(labelForFolderUri(saved.folderUri));
        setStep("key");
        const wrapped = await hasWrappedKey();
        if (live && wrapped) {
          setCanBiometric(true);
          autoBioRef.current = true;
        }
      }
      if (live) setBooted(true);
    })();
    return () => {
      live = false;
    };
  }, []);

  const chooseFolder = async () => {
    setFolderBusy(true);
    setFolderError(null);
    try {
      const uri = await pickFolder();
      if (!uri) {
        setFolderError(`Choose ${SUGGESTED_SAVE_FOLDER} so Mega List can save there.`);
        return;
      }
      await flushStorage();
      await adoptFolder(uri);
      holdStorage(false);
      await reloadStorage();
      setRelocate(false);
      setFolderUri(uri);
      setFolderLabel(labelForFolderUri(uri));
    } catch (e) {
      setFolderError(e instanceof Error ? e.message : String(e));
    } finally {
      setFolderBusy(false);
    }
  };

  const notNow = async () => {
    await declineRelocate();
    holdStorage(false);
    await reloadStorage();
    setRelocate(false);
    const saved = getSaveState();
    setFolderUri(saved.folderUri);
    await proceedToKey();
  };

  const proceedToKey = async () => {
    if (isSignedIn()) {
      router.replace("/(app)");
      return;
    }
    const installed = await isStellarTimeLockInstalled();
    setWalletInstalled(installed);
    const wrapped = await hasWrappedKey();
    if (wrapped) {
      setCanBiometric(true);
      autoBioRef.current = true;
    }
    setStep("key");
  };

  // Seed once per install: derive the public key, keep only that (secure store), drop the seed.
  const finishWithSeed = async (seed: string) => {
    try {
      await signInWithSeed(seed, secureSessionPort, expoSha512);
    } catch (e) {
      setKeyError(e instanceof Error ? e.message : "Couldn't sign in with that key.");
      return;
    }
    setSeedInput("");
    setPhraseInput("");
    setGeneratedSeed(null);
    router.replace("/(app)");
  };

  const unlockBiometric = useCallback(async () => {
    setKeyError(null);
    setBioBusy(true);
    try {
      const ok = await unlockWithStoredKey(androidKeystorePort());
      if (ok) {
        // One-time move from the 1.1.x fingerprint wrap to the saved session.
        const key = getDerivedKey();
        try {
          if (key) await signInWithRawKey(key, secureSessionPort, expoSha512);
        } finally {
          key?.fill(0);
          clearSessionSeed();
        }
        await deleteWrappedKey();
        router.replace("/(app)");
        return;
      }
      setKeyError("Unlock was cancelled. Pick a key from StellarTimeLock or enter the seed.");
    } catch (e) {
      setKeyError(e instanceof Error ? e.message : "Couldn't unlock with fingerprint.");
    } finally {
      setBioBusy(false);
    }
  }, [router]);

  useEffect(() => {
    if (!booted || step !== "key" || !autoBioRef.current) return;
    autoBioRef.current = false;
    void unlockBiometric();
  }, [booted, step, unlockBiometric]);

  // --- Key entry handlers ---

  const enterSeed = () => {
    setKeyError(null);
    const s = seedInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!isValidSecretSeed(s)) {
      setKeyError("That doesn't look like a valid Stellar seed (S…, 56 characters).");
      return;
    }
    finishWithSeed(s);
  };

  const enterPhrase = async () => {
    setKeyError(null);
    setKeyBusy("derive");
    try {
      const normalized = phraseInput.trim().toLowerCase().replace(/\s+/g, " ");
      const wordCount = normalized.split(" ").length;
      if (wordCount !== 12 && wordCount !== 24) {
        setKeyError(`Recovery phrase must be 12 or 24 words (you entered ${wordCount}).`);
        return;
      }
      const seed = await mnemonicToStellarSeed(normalized);
      finishWithSeed(seed);
    } catch (e) {
      setKeyError(e instanceof Error ? e.message : "Couldn't derive key from that phrase.");
    } finally {
      setKeyBusy(null);
    }
  };

  const fromWallet = async () => {
    setKeyError(null);
    setKeyBusy("wallet");
    try {
      const result = await pickSecretFromStellarTimeLock();
      if (result.status === "ok") { finishWithSeed(result.secretSeed); return; }
      if (result.status === "error") setKeyError(result.message);
    } finally {
      setKeyBusy(null);
    }
  };

  const createNewKey = async () => {
    setKeyError(null);
    setKeyBusy("generate");
    try {
      const seed = await generateSecretSeed();
      setGeneratedSeed(seed);
      setSeedConfirmed(false);
    } finally {
      setKeyBusy(null);
    }
  };

  const confirmNewKey = () => {
    if (!generatedSeed) return;
    finishWithSeed(generatedSeed);
  };

  // ──────────────────────────────────────────────

  if (!booted) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <View style={styles.boot}>
          <ActivityIndicator color={colors.teal} />
        </View>
      </SafeAreaView>
    );
  }

  if (step === "folder") {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <Text style={styles.stepBadge}>Step 1 of 2</Text>
          </View>
          <Feather name="folder" size={32} color={colors.teal} />
          <Text style={styles.title}>{relocate ? "New save folder" : "Save location"}</Text>
          {relocate ? (
            <Text style={styles.body}>
              Mega List now saves to {SUGGESTED_SAVE_FOLDER}/{LISTS_APP_FOLDER}. Tap the button and pick the{" "}
              {SUGGESTED_SAVE_FOLDER} folder once. Your lists come along. Old files stay where they are.
            </Text>
          ) : (
            <Text style={styles.body}>
              Mega List saves to {SUGGESTED_SAVE_FOLDER}/{LISTS_APP_FOLDER}. Tap the button and pick the{" "}
              {SUGGESTED_SAVE_FOLDER} folder. Lists already saved in other folders are copied in, never moved.
            </Text>
          )}

          {folderLabel && !relocate ? (
            <View style={styles.successRow}>
              <Feather name="check-circle" size={18} color={colors.success} />
              <Text style={styles.successText}>{folderLabel}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => void chooseFolder()}
            disabled={folderBusy}
            style={[styles.btn, styles.btnOutline]}
            testID="save-setup-choose"
          >
            {folderBusy
              ? <ActivityIndicator color={colors.teal} />
              : <Text style={styles.btnOutlineText}>{relocate ? `Pick ${SUGGESTED_SAVE_FOLDER}` : folderLabel ? "Change folder" : "Choose folder"}</Text>}
          </Pressable>

          {relocate ? (
            <Pressable onPress={() => void notNow()} style={styles.linkBtn} testID="save-setup-relocate-later">
              <Text style={styles.linkText}>Not now — keep {folderLabel ?? "the current folder"}</Text>
            </Pressable>
          ) : null}

          {folderError ? <Text style={styles.error}>{folderError}</Text> : null}

          <Pressable
            onPress={() => void proceedToKey()}
            disabled={!folderUri || folderBusy}
            style={[styles.btn, !folderUri && styles.btnDisabled]}
          >
            <Text style={styles.btnText}>Next: Enter your key →</Text>
          </Pressable>
          <Text style={styles.byline}>{Branding.BYLINE}</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ─── Step 2: Key ──────────────────────────────

  if (generatedSeed) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Feather name="key" size={32} color={colors.gold} />
          <Text style={styles.title}>Back up your new key</Text>
          <Text style={styles.body}>
            This is your Stellar secret seed. Write it down and keep it somewhere safe. You cannot recover it if you lose it.
          </Text>
          <View style={styles.seedBox}>
            <Text style={styles.seedText} selectable>{generatedSeed}</Text>
          </View>
          <Text style={styles.body}>
            ⚠️ Do not share this with anyone. Anyone who has it can use your key.
          </Text>
          <Pressable
            onPress={() => setSeedConfirmed((v) => !v)}
            style={styles.checkRow}
          >
            <View style={[styles.checkBox, seedConfirmed && styles.checkBoxOn]}>
              {seedConfirmed ? <Feather name="check" size={14} color={colors.textInverse} /> : null}
            </View>
            <Text style={styles.checkLabel}>I've written down my seed and saved it safely</Text>
          </Pressable>

          <Pressable
            onPress={confirmNewKey}
            disabled={!seedConfirmed}
            style={[styles.btn, !seedConfirmed && styles.btnDisabled]}
          >
            <Text style={styles.btnText}>Continue</Text>
          </Pressable>
          <Pressable onPress={() => setGeneratedSeed(null)} style={styles.linkBtn}>
            <Text style={styles.linkText}>← Back</Text>
          </Pressable>
          <Text style={styles.byline}>{Branding.BYLINE}</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <Text style={styles.stepBadge}>Step 2 of 2</Text>
        </View>
        <Feather name="lock" size={32} color={colors.teal} />
        <Text style={styles.title}>Your Stellar key</Text>
        <Text style={styles.body}>
          The seed stays in memory for this visit and is never saved. Mega List keeps only your public key (the G address) on this phone, so you do not have to type the seed again.
        </Text>

        {canBiometric ? (
          <Pressable
            onPress={() => void unlockBiometric()}
            disabled={bioBusy}
            style={[styles.btn, bioBusy && styles.btnDisabled]}
            testID="save-setup-biometric"
          >
            {bioBusy
              ? <ActivityIndicator color={colors.textInverse} />
              : <Text style={styles.btnText}>Unlock with fingerprint</Text>}
          </Pressable>
        ) : null}

        {walletInstalled ? (
          <Pressable
            onPress={() => void fromWallet()}
            disabled={!!keyBusy}
            style={[styles.btn, styles.btnOutline, !!keyBusy && styles.btnDisabled]}
            testID="save-setup-from-wallet"
          >
            {keyBusy === "wallet"
              ? <ActivityIndicator color={colors.teal} />
              : <Text style={styles.btnOutlineText}>From StellarTimeLock</Text>}
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => void createNewKey()}
          disabled={!!keyBusy}
          style={[styles.btn, styles.btnOutline, !!keyBusy && styles.btnDisabled]}
          testID="save-setup-create-key"
        >
          {keyBusy === "generate"
            ? <ActivityIndicator color={colors.teal} />
            : <Text style={styles.btnOutlineText}>Create a new key</Text>}
        </Pressable>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or paste / phrase</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.tabs}>
          {(["seed", "phrase"] as SeedTab[]).map((t) => (
            <Pressable
              key={t}
              style={[styles.tab, tab === t && styles.tabOn]}
              onPress={() => { setTab(t); setKeyError(null); }}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>
                {t === "seed" ? "S… seed" : "Recovery phrase"}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === "seed" ? (
          <>
            <SeedField
              value={seedInput}
              onChangeText={setSeedInput}
              placeholder="S…AAAA  (56 characters)"
              placeholderTextColor={colors.textTertiary}
              style={styles.field}
              testID="save-setup-seed-input"
            />
            <Pressable
              onPress={enterSeed}
              disabled={!!keyBusy || !seedInput.trim()}
              style={[styles.btn, (!seedInput.trim() || !!keyBusy) && styles.btnDisabled]}
              testID="save-setup-seed-enter"
            >
              <Text style={styles.btnText}>Use this seed</Text>
            </Pressable>
          </>
        ) : (
          <>
            <TextInput
              value={phraseInput}
              onChangeText={setPhraseInput}
              placeholder="word1 word2 word3 … (12 or 24 words)"
              placeholderTextColor={colors.textTertiary}
              style={[styles.field, styles.fieldTall]}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              testID="save-setup-phrase-input"
            />
            <Pressable
              onPress={() => void enterPhrase()}
              disabled={keyBusy === "derive" || !phraseInput.trim()}
              style={[styles.btn, (!phraseInput.trim() || keyBusy === "derive") && styles.btnDisabled]}
              testID="save-setup-phrase-enter"
            >
              {keyBusy === "derive"
                ? <ActivityIndicator color={colors.textInverse} />
                : <Text style={styles.btnText}>Derive key from phrase</Text>}
            </Pressable>
          </>
        )}

        {keyError ? <Text style={styles.error}>{keyError}</Text> : null}

        <Pressable onPress={() => setStep("folder")} style={styles.linkBtn}>
          <Text style={styles.linkText}>← Back to folder</Text>
        </Pressable>
        <Text style={styles.byline}>{Branding.BYLINE}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%", backgroundColor: colors.background },
  scroll: { flex: 1, width: "100%" },
  content: {
    width: "100%",
    flexGrow: 1,
    padding: spacing.md,
    gap: 12,
  },
  headerRow: { flexDirection: "row", alignItems: "center" },
  stepBadge: {
    color: colors.teal,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    backgroundColor: colors.tealMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  title: { color: colors.text, fontSize: 24, fontWeight: "800", flexShrink: 1 },
  body: { color: colors.textSecondary, fontSize: 20, lineHeight: 28, flexShrink: 1 },

  successRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  successText: { color: colors.success, fontSize: 20, flex: 1, flexShrink: 1 },

  btn: {
    width: "100%",
    backgroundColor: colors.teal,
    borderRadius: radii.lg,
    paddingVertical: 13,
    alignItems: "center",
  },
  btnText: { color: colors.textInverse, fontSize: 20, fontWeight: "700" },
  btnDisabled: { opacity: 0.4 },
  btnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.teal,
  },
  btnOutlineText: { color: colors.teal, fontSize: 20, fontWeight: "700" },

  tabs: { flexDirection: "row", borderRadius: radii.md, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", backgroundColor: colors.surface },
  tabOn: { backgroundColor: colors.teal },
  tabText: { color: colors.textTertiary, fontSize: 20, fontWeight: "600" },
  tabTextOn: { color: colors.textInverse },

  field: {
    width: "100%",
    color: colors.text,
    fontSize: 20,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  fieldTall: { minHeight: 90, textAlignVertical: "top" },

  divider: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textTertiary, fontSize: 18 },

  boot: { flex: 1, alignItems: "center", justifyContent: "center" },
  error: { color: colors.gold, fontSize: 20, lineHeight: 28, flexShrink: 1 },

  linkBtn: { alignItems: "center", paddingVertical: 8 },
  linkText: { color: colors.textTertiary, fontSize: 20 },
  byline: { color: colors.textTertiary, fontSize: 18, textAlign: "center", marginTop: 8 },

  seedBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  seedText: { color: colors.gold, fontSize: 20, lineHeight: 28, letterSpacing: 0.5, fontFamily: "monospace" },

  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
  },
  checkBoxOn: { backgroundColor: colors.teal },
  checkLabel: { color: colors.text, fontSize: 20, lineHeight: 28, flex: 1, flexShrink: 1 },
});
