// Home filter (1.2.2): one full-width dropdown button instead of a sideways chip row.
// The button reads like "All lists (6) ▾". Tapping it opens a sheet with All plus each
// kind that has lists, with its emoji and count. Picking one filters and closes the sheet.

import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radii, spacing, stlBright, typography } from "@/src/theme";

export interface FilterOption<Id extends string> {
  id: Id;
  label: string;
  /** Kind emoji. Empty for "All". Always drawn at full colour and brightness. */
  glyph: string;
  n: number;
}

interface Props<Id extends string> {
  options: readonly FilterOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Screenshot/preview only: start with the menu open. */
  initialOpen?: boolean;
}

export function filterButtonLabel<Id extends string>(opt: FilterOption<Id>): string {
  return opt.id === "all" ? `${opt.label} (${opt.n})` : `${opt.glyph ? `${opt.glyph} ` : ""}${opt.label} (${opt.n})`;
}

export function FilterMenu<Id extends string>({ options, value, onChange, initialOpen = false }: Props<Id>) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(initialOpen);
  const current = options.find((o) => o.id === value) ?? options[0];
  if (!current) return null;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setOpen(true)}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={`Filter lists: ${current.label}`}
        accessibilityState={{ expanded: open }}
        testID="lists-filter-button"
      >
        <Text style={styles.buttonText} numberOfLines={1}>{filterButtonLabel(current)}</Text>
        <Feather name="chevron-down" size={24} color={stlBright.gold} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.root}>
          <Pressable style={styles.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close filter menu" />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.sm }]} testID="lists-filter-menu">
            <Text style={styles.title}>Show</Text>
            <ScrollView style={styles.listScroll} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
              {options.map((o) => {
                const on = o.id === value;
                return (
                  <Pressable
                    key={o.id}
                    onPress={() => {
                      onChange(o.id);
                      setOpen(false);
                    }}
                    style={[styles.row, on && styles.rowOn]}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: on }}
                    testID={`lists-filter-${o.id}`}
                  >
                    <Text style={styles.glyph}>{o.glyph || "☰"}</Text>
                    <Text style={[styles.rowText, on && styles.rowTextOn]} numberOfLines={1}>{o.label}</Text>
                    <Text style={styles.count}>{o.n}</Text>
                    <View style={styles.tick}>
                      {on ? <Feather name="check" size={22} color={stlBright.gold} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  button: {
    width: "100%",
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    borderWidth: 2.5,
    borderColor: stlBright.gold,
    backgroundColor: stlBright.card,
    shadowColor: stlBright.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  buttonText: { flex: 1, minWidth: 0, color: stlBright.text, fontSize: 20, lineHeight: 26, fontWeight: "700" },

  root: { flex: 1, width: "100%", justifyContent: "flex-end" },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.scrim },
  sheet: {
    width: "100%",
    maxHeight: "80%",
    backgroundColor: "#1D1150",
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderRightWidth: 2.5,
    borderColor: stlBright.gold,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: 10,
  },
  title: { color: stlBright.text, ...typography.heading },
  listScroll: { flexGrow: 0, flexShrink: 1, width: "100%" },
  list: { width: "100%", gap: 8, paddingBottom: 4 },
  row: {
    width: "100%",
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: stlBright.line,
    backgroundColor: stlBright.glyph,
  },
  rowOn: { borderColor: stlBright.gold, backgroundColor: "#3A2A6E" },
  // Emoji: no opacity, tint or colour on the Text, so it keeps its own full colour.
  glyph: { fontSize: 24, width: 32, textAlign: "center", color: stlBright.text },
  rowText: { flex: 1, minWidth: 0, color: stlBright.text2, fontSize: 20, lineHeight: 26, fontWeight: "600" },
  rowTextOn: { color: stlBright.text, fontWeight: "800" },
  count: { color: stlBright.text2, fontSize: 20, fontWeight: "700", fontVariant: ["tabular-nums"] },
  tick: { width: 26, alignItems: "center" },
});
