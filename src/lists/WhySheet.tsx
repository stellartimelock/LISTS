import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";

import {
  isValidWebsite,
  normalizeWebsite,
  type CheckReason,
  type ListItem,
} from "@/src/lists/model";
import { colors, radii, spacing, typography } from "@/src/theme";

const CHOICES: { id: CheckReason; label: string }[] = [
  { id: "website", label: "Has a website" },
  { id: "closed", label: "Permanently closed" },
  { id: "other", label: "Other" },
];

export interface WhySheetSave {
  checkReason: CheckReason;
  checkNote: string;
  website?: string;
}

interface WhySheetProps {
  visible: boolean;
  item: ListItem | null;
  onSave: (payload: WhySheetSave) => void;
  onSkip: () => void;
  /** Back / scrim. Fresh check-off stays unchecked; an edit keeps the item checked. */
  onCancel: () => void;
}

export function WhySheet({ visible, item, onSave, onSkip, onCancel }: WhySheetProps) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<CheckReason | null>(null);
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !item) return;
    setReason(item.checkReason ?? null);
    setNote(item.checkNote ?? "");
    setUrl(item.website ?? "");
    setError(null);
  }, [visible, item]);

  const save = () => {
    if (!reason) {
      setError("Pick a reason, or Skip.");
      return;
    }
    if (reason === "website") {
      const normalized = normalizeWebsite(url);
      if (!isValidWebsite(normalized)) {
        setError("Enter a website URL.");
        return;
      }
      setUrl(normalized);
      onSave({ checkReason: reason, checkNote: note, website: normalized });
      return;
    }
    onSave({ checkReason: reason, checkNote: note });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <View style={styles.root}>
          <Pressable style={styles.scrim} onPress={onCancel} accessibilityLabel="Cancel" />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <Text style={styles.title}>Why?</Text>

            {CHOICES.map((choice) => {
              const on = reason === choice.id;
              return (
                <Pressable
                  key={choice.id}
                  onPress={() => {
                    setReason(choice.id);
                    setError(null);
                  }}
                  style={[styles.choice, on && styles.choiceOn]}
                  testID={`lists-why-${choice.id}`}
                >
                  <Feather
                    name={on ? "check-circle" : "circle"}
                    size={20}
                    color={on ? colors.teal : colors.textTertiary}
                  />
                  <Text style={[styles.choiceText, on && styles.choiceTextOn]}>{choice.label}</Text>
                </Pressable>
              );
            })}

            {reason === "website" ? (
              <TextInput
                value={url}
                onChangeText={(next) => {
                  setUrl(next);
                  setError(null);
                }}
                placeholder="https://example.com"
                placeholderTextColor={colors.textTertiary}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                style={styles.field}
                testID="lists-why-url"
              />
            ) : null}

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Note (optional)"
              placeholderTextColor={colors.textTertiary}
              style={[styles.field, styles.noteField]}
              multiline
              testID="lists-why-note"
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.actions}>
              <Pressable onPress={save} style={styles.saveBtn} testID="lists-why-save">
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
              <Pressable onPress={onSkip} style={styles.skipBtn} testID="lists-why-skip">
                <Text style={styles.skipText}>Skip</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: "100%" },
  root: { flex: 1, width: "100%", justifyContent: "flex-end" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    width: "100%",
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: "800" },
  choice: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceOn: { borderColor: colors.teal, backgroundColor: colors.tealMuted },
  choiceText: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    flex: 1,
    flexShrink: 1,
  },
  choiceTextOn: { fontWeight: "700" },
  field: {
    width: "100%",
    color: colors.text,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteField: { minHeight: 72, textAlignVertical: "top" },
  error: { color: colors.gold, fontSize: 20, lineHeight: 28, flexShrink: 1 },
  actions: { flexDirection: "row", gap: 10, width: "100%" },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.teal,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveText: { color: colors.textInverse, fontSize: 18, fontWeight: "800" },
  skipBtn: {
    flex: 1,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  skipText: { color: colors.textSecondary, fontSize: 18, fontWeight: "700" },
});
