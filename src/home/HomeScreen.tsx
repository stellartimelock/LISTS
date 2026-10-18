import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { findOsSave, parseOsEntries } from "@/src/save/folder";
import { getSaveState } from "@/src/save/controller";
import { storage } from "@/src/utils/storage";
import { colors, radii, spacing } from "@/src/theme";
import {
  LIST_KIND_META,
  emptyList,
  formatSignedTotal,
  importTaskNotes,
  newId,
  parseNumberLine,
  sumNumberItems,
  type ListKind,
  type UserList,
} from "@/src/lists/model";

const KEY = "stl_lists_v1";
const KINDS = Object.keys(LIST_KIND_META) as ListKind[];

// Emoji per item based on list kind
function itemEmoji(kind: ListKind, checked: boolean): string {
  if (checked) return "✨";
  switch (kind) {
    case "checklist": return "◻️";
    case "packing":   return "📦";
    case "ranked":    return "⭐";
    case "numbered":  return "▶️";
    case "simple":    return "·";
    case "numbers":   return "·";
  }
}

export default function ListsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [lists, setLists] = useState<UserList[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const persist = useCallback((next: UserList[]) => {
    setLists(next);
    void storage.setItem(KEY, next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      void (async () => {
        const saved = (await storage.getItem<UserList[]>(KEY, [])) ?? [];
        let next = Array.isArray(saved) ? saved : [];
        if (next.length === 0) {
          const raw = await findOsSave(getSaveState().folderUri ?? "");
          next = importTaskNotes(parseOsEntries(raw));
          if (next.length) await storage.setItem(KEY, next);
        }
        if (!live) return;
        setLists(next);
        setOpenId((id) => (id && next.some((list) => list.id === id) ? id : next[0]?.id ?? null));
      })();
      return () => {
        live = false;
      };
    }, []),
  );

  const open = lists.find((list) => list.id === openId) ?? null;
  const meta = open ? LIST_KIND_META[open.kind] : null;

  const addList = (kind: ListKind) => {
    const list = emptyList(kind);
    persist([list, ...lists]);
    setOpenId(list.id);
  };

  const patch = (partial: Partial<UserList>) => {
    if (!open) return;
    persist(lists.map((list) =>
      list.id === open.id ? { ...list, ...partial, updatedAt: Date.now() } : list,
    ));
  };

  const addItem = () => {
    if (!open || !draft.trim()) return;
    patch({ items: [...open.items, { id: newId("i"), text: draft.trim(), checked: false }] });
    setDraft("");
  };

  const deleteItem = (itemId: string) => {
    if (!open) return;
    patch({ items: open.items.filter((row) => row.id !== itemId) });
  };

  const deleteList = (id: string) => {
    const next = lists.filter((l) => l.id !== id);
    persist(next);
    if (openId === id) setOpenId(next[0]?.id ?? null);
    setDeleteId(null);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="lists-screen">
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>🌌 Mega List</Text>
            <Text style={styles.lead}>Not only to-dos.</Text>
          </View>
          <Pressable
            onPress={() => router.push("/settings")}
            style={styles.gearBtn}
            hitSlop={10}
            testID="lists-settings"
          >
            <Feather name="settings" size={20} color={colors.textTertiary} />
          </Pressable>
        </View>

        {/* Kind chips */}
        <View style={styles.kinds}>
          {KINDS.map((kind) => {
            const m = LIST_KIND_META[kind];
            return (
              <Pressable
                key={kind}
                onPress={() => addList(kind)}
                style={[styles.kind, { borderColor: m.accent + "55" }]}
                testID={`lists-new-${kind}`}
              >
                <Text style={styles.kindEmoji}>{m.emoji}</Text>
                <Text style={[styles.kindText, { color: m.accent }]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* List cards + editor */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.md }]}
          keyboardShouldPersistTaps="handled"
        >
          {lists.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🌠</Text>
              <Text style={styles.emptyText}>No lists yet. Tap a kind above to create one.</Text>
            </View>
          ) : null}

          {lists.map((list) => {
            const m = LIST_KIND_META[list.kind];
            const isOpen = openId === list.id;
            const isDeleting = deleteId === list.id;
            return (
              <Pressable
                key={list.id}
                onPress={() => { setOpenId(list.id); setDeleteId(null); }}
                style={[styles.card, isOpen && { borderColor: m.accent }]}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardEmoji}>{m.emoji}</Text>
                  <View style={styles.cardTitles}>
                    <Text style={styles.cardTitle}>{list.title}</Text>
                    <Text style={[styles.cardMeta, { color: m.accent }]}>
                      {list.kind === "numbers"
                        ? `${m.label} · ${formatSignedTotal(sumNumberItems(list.items))}`
                        : `${m.label} · ${list.items.length} item${list.items.length !== 1 ? "s" : ""}`}
                    </Text>
                  </View>
                  <Pressable
                    onPress={(e) => { e.stopPropagation(); setDeleteId(isDeleting ? null : list.id); }}
                    hitSlop={10}
                    style={styles.moreBtn}
                  >
                    <Feather name="more-horizontal" size={18} color={colors.textTertiary} />
                  </Pressable>
                </View>

                {isDeleting ? (
                  <View style={styles.deleteRow}>
                    <Text style={styles.deletePrompt}>Delete this list?</Text>
                    <Pressable onPress={() => deleteList(list.id)} style={styles.deleteBtn}>
                      <Text style={styles.deleteBtnText}>Delete</Text>
                    </Pressable>
                    <Pressable onPress={() => setDeleteId(null)} style={styles.cancelBtn}>
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </Pressable>
                  </View>
                ) : null}
              </Pressable>
            );
          })}

          {/* Editor */}
          {open && meta ? (
            <View style={[styles.editor, { borderColor: meta.accent + "44" }]}>
              <View style={styles.editorHeader}>
                <Text style={styles.editorEmoji}>{meta.emoji}</Text>
                <TextInput
                  value={open.title}
                  onChangeText={(title) => patch({ title })}
                  style={styles.titleInput}
                  testID="lists-title"
                />
              </View>
              <Text style={[styles.editorHint, { color: meta.accent }]}>{meta.hint}</Text>

              {open.kind === "numbers" ? (
                <View style={styles.totalRow} testID="lists-numbers-total">
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={[styles.totalValue, { color: meta.accent }]}>
                    {formatSignedTotal(sumNumberItems(open.items))}
                  </Text>
                </View>
              ) : null}

              {open.items.map((item, idx) => {
                const parsed = open.kind === "numbers" ? parseNumberLine(item.text) : null;
                const isNote = open.kind === "numbers" && parsed == null;
                return (
                  <View key={item.id} style={styles.row}>
                    {open.kind === "numbers" ? (
                      <Text style={[styles.num, { color: isNote ? colors.textTertiary : meta.accent }]}>
                        {isNote ? "·" : (parsed ?? 0) < 0 ? "−" : "+"}
                      </Text>
                    ) : meta.checks ? (
                      <Pressable
                        onPress={() =>
                          patch({
                            items: open.items.map((row) =>
                              row.id === item.id ? { ...row, checked: !row.checked } : row,
                            ),
                          })
                        }
                        style={[styles.check, item.checked && { backgroundColor: meta.accent, borderColor: meta.accent }]}
                      >
                        {item.checked ? <Feather name="check" size={13} color={colors.textInverse} /> : null}
                      </Pressable>
                    ) : (
                      <Text style={[styles.num, { color: meta.accent }]}>{idx + 1}.</Text>
                    )}
                    <Text
                      style={[
                        open.kind === "numbers" ? styles.numbersItemText : styles.itemText,
                        item.checked && styles.done,
                        isNote && styles.noteText,
                      ]}
                    >
                      {item.text}
                    </Text>
                    {open.kind === "numbers" ? (
                      isNote ? <Text style={styles.noteTag}>note</Text> : null
                    ) : (
                      <Text style={styles.itemEmoji}>{itemEmoji(open.kind, item.checked)}</Text>
                    )}
                    <Pressable onPress={() => deleteItem(item.id)} hitSlop={8} style={styles.removeBtn}>
                      <Feather name="x" size={14} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                );
              })}

              <View style={styles.addRow}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={open.kind === "numbers" ? "+12 or −5…" : `Add to ${open.title}…`}
                  placeholderTextColor={colors.textTertiary}
                  style={[styles.field, { borderColor: meta.accent + "44" }]}
                  onSubmitEditing={addItem}
                  testID="lists-item-input"
                />
                <Pressable
                  onPress={addItem}
                  style={[styles.addBtn, { backgroundColor: meta.accent }]}
                  testID="lists-add-item"
                >
                  <Feather name="plus" size={18} color={colors.textInverse} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%", backgroundColor: colors.background },
  fill: { flex: 1, width: "100%" },
  scroll: { flex: 1, width: "100%" },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: 6,
  },
  headerLeft: { flex: 1 },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  lead: { color: colors.textTertiary, fontSize: 14, marginTop: 1 },
  gearBtn: { padding: 4, marginTop: 4 },

  kinds: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.md,
    gap: 6,
    paddingBottom: spacing.sm,
  },
  kind: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
  },
  kindEmoji: { fontSize: 14 },
  kindText: { fontWeight: "700", fontSize: 14 },

  body: { width: "100%", paddingHorizontal: spacing.md, paddingTop: 4, gap: spacing.sm },

  empty: { alignItems: "center", paddingTop: spacing.xl, gap: spacing.sm },
  emptyEmoji: { fontSize: 48 },
  emptyText: { color: colors.textTertiary, fontSize: 16, textAlign: "center", lineHeight: 24 },

  card: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardEmoji: { fontSize: 22 },
  cardTitles: { flex: 1 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "700", flexShrink: 1 },
  cardMeta: { fontSize: 13, fontWeight: "600", marginTop: 1 },
  moreBtn: { padding: 4 },

  deleteRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: colors.borderSubtle },
  deletePrompt: { color: colors.textSecondary, fontSize: 13, flex: 1 },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 5, backgroundColor: colors.dangerMuted, borderRadius: radii.pill },
  deleteBtnText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  cancelBtn: { paddingHorizontal: 10, paddingVertical: 5 },
  cancelBtnText: { color: colors.textTertiary, fontSize: 13 },

  editor: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  editorHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  editorEmoji: { fontSize: 20 },
  titleInput: {
    flex: 1,
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 5,
  },
  editorHint: { fontSize: 13, fontWeight: "600" },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: colors.borderSubtle,
  },
  totalLabel: { color: colors.textTertiary, fontSize: 14, fontWeight: "700", letterSpacing: 0.4 },
  totalValue: { fontSize: 20, lineHeight: 28, fontWeight: "800", fontVariant: ["tabular-nums"] },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 4,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
    flexShrink: 0,
  },
  num: { fontWeight: "800", minWidth: 28, fontSize: 16, lineHeight: 24, flexShrink: 0 },
  itemText: { color: colors.text, fontSize: 16, lineHeight: 24, flex: 1, flexShrink: 1 },
  numbersItemText: { color: colors.text, fontSize: 20, lineHeight: 28, flex: 1, flexShrink: 1 },
  noteText: { color: colors.textTertiary },
  noteTag: { color: colors.textTertiary, fontSize: 11, fontWeight: "700", marginTop: 6, flexShrink: 0 },
  itemEmoji: { fontSize: 14, marginTop: 4, flexShrink: 0 },
  done: { textDecorationLine: "line-through", color: colors.textTertiary },
  removeBtn: { padding: 4, marginTop: 2 },

  addRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  field: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
