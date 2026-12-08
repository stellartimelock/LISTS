// New list sheet: pick a template, name it, create. Home kind chips are
// filters now; this sheet is the one way to start a list.

import Feather from "@expo/vector-icons/Feather";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getTemplate, LIST_TEMPLATES, type TemplateId } from "@/src/lists/templates";
import { colors, radii, spacing, typography } from "@/src/theme";

export interface NewListChoice {
  template: TemplateId;
  title: string;
  starters: boolean;
}

interface Props {
  visible: boolean;
  onCreate: (choice: NewListChoice) => void;
  onCancel: () => void;
  /** Screenshot/preview only: start with this template picked. */
  initialTemplate?: TemplateId;
}

export function NewListSheet({ visible, onCreate, onCancel, initialTemplate = "checklist" }: Props) {
  const insets = useSafeAreaInsets();
  const [picked, setPicked] = useState<TemplateId>(initialTemplate);
  const [title, setTitle] = useState("");
  const [starters, setStarters] = useState(true);

  useEffect(() => {
    if (!visible) return;
    setPicked(initialTemplate);
    setTitle("");
    setStarters(true);
  }, [visible, initialTemplate]);

  const t = getTemplate(picked);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <View style={styles.root}>
          <Pressable style={styles.scrim} onPress={onCancel} accessibilityLabel="Close" />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.sm }]} testID="new-list-sheet">
            <View style={styles.headRow}>
              <Text style={styles.title}>New list</Text>
              <Pressable onPress={onCancel} hitSlop={12} style={styles.close} testID="new-list-close">
                <Feather name="x" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={`Name (${t.label})`}
              placeholderTextColor={colors.textTertiary}
              style={styles.field}
              returnKeyType="done"
              testID="new-list-name"
            />

            <ScrollView style={styles.gridScroll} contentContainerStyle={styles.grid} keyboardShouldPersistTaps="handled">
              {LIST_TEMPLATES.map((tpl) => {
                const on = tpl.id === picked;
                return (
                  <Pressable
                    key={tpl.id}
                    onPress={() => setPicked(tpl.id)}
                    style={[styles.option, on && styles.optionOn]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    testID={`new-list-kind-${tpl.id}`}
                  >
                    <Text style={[styles.glyph, on && styles.glyphOn]}>{tpl.glyph}</Text>
                    <Text style={[styles.optionText, on && styles.optionTextOn]} numberOfLines={2}>
                      {tpl.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.hint}>{t.hint}</Text>

            {t.starters.length ? (
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel} numberOfLines={2}>
                  Start with {t.starters.slice(0, 2).join(", ")}…
                </Text>
                <Switch
                  value={starters}
                  onValueChange={setStarters}
                  trackColor={{ false: colors.trackOff, true: colors.teal }}
                  thumbColor={colors.thumbOn}
                  testID="new-list-starters"
                />
              </View>
            ) : null}

            <Pressable
              onPress={() => onCreate({ template: picked, title, starters })}
              style={styles.create}
              testID="new-list-create"
            >
              <Feather name="plus" size={22} color={colors.textInverse} />
              <Text style={styles.createText}>Create {title.trim() ? "list" : t.label}</Text>
            </Pressable>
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
    maxHeight: "92%",
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: colors.text, ...typography.title, flexShrink: 1 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  field: {
    width: "100%",
    color: colors.text,
    fontSize: typography.body.fontSize,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gridScroll: { flexGrow: 0, flexShrink: 1, width: "100%" },
  grid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: {
    flexBasis: "48%",
    flexGrow: 1,
    minWidth: 0,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionOn: { borderColor: colors.teal, backgroundColor: colors.tealMuted },
  glyph: { color: colors.textSecondary, fontSize: 20, width: 26, textAlign: "center" },
  glyphOn: { color: colors.teal },
  optionText: { color: colors.text, fontSize: 18, lineHeight: 22, fontWeight: "600", flex: 1, flexShrink: 1 },
  optionTextOn: { color: colors.text, fontWeight: "800" },
  hint: { color: colors.textSecondary, ...typography.meta },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  switchLabel: { color: colors.text, fontSize: 18, lineHeight: 24, flex: 1, flexShrink: 1 },
  create: {
    width: "100%",
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.teal,
    borderRadius: radii.md,
  },
  createText: { color: colors.textInverse, fontSize: 20, fontWeight: "800" },
});
