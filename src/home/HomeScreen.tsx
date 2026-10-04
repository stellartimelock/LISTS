import { Feather } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { findOsSave, parseOsEntries } from "@/src/save/folder";
import { getSaveState } from "@/src/save/controller";
import { storage } from "@/src/utils/storage";
import { colors, radii, spacing } from "@/src/theme";
import {
  LIST_KIND_META,
  emptyList,
  importTaskNotes,
  newId,
  type ListKind,
  type UserList,
} from "@/src/lists/model";

const KEY = "stl_lists_v1";
const KINDS = Object.keys(LIST_KIND_META) as ListKind[];

export default function ListsScreen() {
  const [lists, setLists] = useState<UserList[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const persist = useCallback((next: UserList[]) => {
    setLists(next);
    void storage.setItem(KEY, next);
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      const saved = (await storage.getItem<UserList[]>(KEY, [])) ?? [];
      let next = Array.isArray(saved) ? saved : [];
      if (next.length === 0) {
        const raw = await findOsSave(getSaveState().folderUri ?? "");
        next = importTaskNotes(parseOsEntries(raw));
        if (next.length) await storage.setItem(KEY, next);
      }
      if (live) {
        setLists(next);
        setOpenId(next[0]?.id ?? null);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const open = lists.find((list) => list.id === openId) ?? null;
  const meta = open ? LIST_KIND_META[open.kind] : null;

  const addList = (kind: ListKind) => {
    const list = emptyList(kind);
    persist([list, ...lists]);
    setOpenId(list.id);
  };

  const patch = (partial: Partial<UserList>) => {
    if (!open) return;
    persist(lists.map((list) => (list.id === open.id ? { ...list, ...partial, updatedAt: Date.now() } : list)));
  };

  const addItem = () => {
    if (!open || !draft.trim()) return;
    patch({
      items: [...open.items, { id: newId("i"), text: draft.trim(), checked: false }],
    });
    setDraft("");
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="lists-screen">
      <Text style={styles.title}>Lists</Text>
      <Text style={styles.lead}>Not only to-dos. Packing, ranked, numbered, simple, or a checklist.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.kinds}>
        {KINDS.map((kind) => (
          <Pressable key={kind} onPress={() => addList(kind)} style={styles.kind} testID={`lists-new-${kind}`}>
            <Text style={styles.kindText}>{LIST_KIND_META[kind].label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView contentContainerStyle={styles.body}>
        {lists.map((list) => (
          <Pressable
            key={list.id}
            onPress={() => setOpenId(list.id)}
            style={[styles.card, openId === list.id && styles.cardOn]}
          >
            <Text style={styles.cardTitle}>{list.title}</Text>
            <Text style={styles.meta}>
              {LIST_KIND_META[list.kind].label} · {list.items.length}
            </Text>
          </Pressable>
        ))}
        {open && meta ? (
          <View style={styles.editor}>
            <TextInput
              value={open.title}
              onChangeText={(title) => patch({ title })}
              style={styles.titleInput}
              testID="lists-title"
            />
            <Text style={styles.meta}>{meta.hint}</Text>
            {open.items.map((item, idx) => (
              <View key={item.id} style={styles.row}>
                {meta.checks ? (
                  <Pressable
                    onPress={() =>
                      patch({
                        items: open.items.map((row) =>
                          row.id === item.id ? { ...row, checked: !row.checked } : row,
                        ),
                      })
                    }
                    style={[styles.check, item.checked && styles.checkOn]}
                  >
                    {item.checked ? <Feather name="check" size={14} color={colors.textInverse} /> : null}
                  </Pressable>
                ) : (
                  <Text style={styles.num}>{idx + 1}.</Text>
                )}
                <Text style={[styles.itemText, item.checked && styles.done]}>{item.text}</Text>
              </View>
            ))}
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Add a line"
              placeholderTextColor={colors.textTertiary}
              style={styles.field}
              onSubmitEditing={addItem}
              testID="lists-item-input"
            />
            <Pressable onPress={addItem} style={styles.btn} testID="lists-add-item">
              <Text style={styles.btnText}>Add</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 26, fontWeight: "800", paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  lead: {
    color: colors.textSecondary,
    fontSize: 20,
    lineHeight: 28,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  kinds: { paddingHorizontal: spacing.md, gap: 8, paddingBottom: spacing.sm },
  kind: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  kindText: { color: colors.teal, fontWeight: "700", fontSize: 16 },
  body: { padding: spacing.md, gap: spacing.sm, paddingBottom: 80 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cardOn: { borderColor: colors.teal },
  cardTitle: { color: colors.text, fontSize: 20, fontWeight: "700" },
  meta: { color: colors.textTertiary, fontSize: 16, marginTop: 2 },
  editor: { gap: spacing.sm, marginTop: spacing.md },
  titleInput: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 6 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: { backgroundColor: colors.teal },
  num: { color: colors.teal, fontWeight: "800", width: 24, fontSize: 20 },
  itemText: { color: colors.text, fontSize: 20, flex: 1 },
  done: { textDecorationLine: "line-through", color: colors.textTertiary },
  field: {
    color: colors.text,
    fontSize: 20,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  btn: {
    backgroundColor: colors.teal,
    borderRadius: radii.lg,
    alignItems: "center",
    paddingVertical: 12,
  },
  btnText: { color: colors.textInverse, fontWeight: "700", fontSize: 20 },
});
