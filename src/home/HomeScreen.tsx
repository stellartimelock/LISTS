import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { findOsSave, parseOsEntries, writeUnderAppFolder } from "@/src/save/folder";
import { getSaveState } from "@/src/save/controller";
import { shareDocument } from "@/src/native/session-keep";
import { storage } from "@/src/utils/storage";
import { colors, radii, spacing, typography } from "@/src/theme";
import { NewListSheet, type NewListChoice } from "@/src/lists/NewListSheet";
import { templateForList, type TemplateId } from "@/src/lists/templates";
import {
  buildReasonsExport,
  REASONS_EXPORT_SUBDIR,
  reasonsExportFileName,
} from "@/src/lists/export-reasons";
import { WhySheet, type WhySheetSave } from "@/src/lists/WhySheet";
import { LISTS_SAVE } from "@/src/lists/save-config";
import {
  LIST_KIND_META,
  applyCheckOff,
  applyDailyReset,
  isOrderedKind,
  listFromTemplate,
  moveItem,
  resetChecks,
  clearCheckOff,
  countCheckedItems,
  formatListCardMeta,
  formatReasonLine,
  formatSignedTotal,
  hidesCheckedByDefault,
  importTaskNotes,
  listAsksReason,
  markChecked,
  newId,
  parseNumberLine,
  shouldShowCheckedToggle,
  showCheckedToggleLabel,
  sumNumberItems,
  visibleListItems,
  type ListItem,
  type UserList,
} from "@/src/lists/model";

const KEY = "stl_lists_v1";
type Filter = TemplateId | "all";

/** Screenshot harness only (web export). Never set in the app build. */
export interface HomePreview {
  lists: UserList[];
  openId?: string | null;
  newSheet?: boolean;
}

export default function ListsScreen({ preview }: { preview?: HomePreview } = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [lists, setLists] = useState<UserList[]>(preview?.lists ?? []);
  const [openId, setOpenId] = useState<string | null>(preview?.openId ?? null);
  const [filter, setFilter] = useState<Filter>("all");
  const [newOpen, setNewOpen] = useState(!!preview?.newSheet);
  const [draft, setDraft] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [whyItemId, setWhyItemId] = useState<string | null>(null);
  const [whyFresh, setWhyFresh] = useState(false);
  const [showCheckedByList, setShowCheckedByList] = useState<Record<string, boolean>>({});

  const persist = useCallback((next: UserList[]) => {
    setLists(next);
    void storage.setItem(KEY, next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (preview) return undefined;
      let live = true;
      void (async () => {
        const saved = (await storage.getItem<UserList[]>(KEY, [])) ?? [];
        let next = Array.isArray(saved) ? saved : [];
        if (next.length === 0) {
          const raw = await findOsSave(getSaveState().folderUri ?? "");
          next = importTaskNotes(parseOsEntries(raw));
          if (next.length) await storage.setItem(KEY, next);
        }
        // Routine lists clear their checks on the first open of a new day.
        const now = Date.now();
        let reset = false;
        next = next.map((list) => {
          const after = applyDailyReset(list, now);
          if (after !== list) reset = true;
          return after;
        });
        if (reset) await storage.setItem(KEY, next);
        if (!live) return;
        setLists(next);
        setOpenId((id) => (id && next.some((list) => list.id === id) ? id : null));
      })();
      return () => {
        live = false;
      };
    }, [preview]),
  );

  // System back closes an open list first; on Home it backgrounds the app.
  useEffect(() => {
    if (!openId) return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setOpenId(null);
      setWhyItemId(null);
      return true;
    });
    return () => sub.remove();
  }, [openId]);

  const open = lists.find((list) => list.id === openId) ?? null;
  const meta = open ? LIST_KIND_META[open.kind] : null;

  const createList = (choice: NewListChoice) => {
    const list = listFromTemplate(choice.template, { title: choice.title, starters: choice.starters });
    persist([list, ...lists]);
    setNewOpen(false);
    setFilter("all");
    setOpenId(list.id);
  };

  const moveRow = (index: number, delta: -1 | 1) => {
    if (!open) return;
    patch({ items: moveItem(open.items, index, delta) });
  };

  const resetOpen = () => {
    if (!open) return;
    const next = resetChecks(open, Date.now());
    persist(lists.map((list) => (list.id === open.id ? next : list)));
    rememberShowChecked(open.id, false);
  };

  const patchList = (id: string, partial: Partial<UserList>) => {
    persist(lists.map((list) =>
      list.id === id ? { ...list, ...partial, updatedAt: Date.now() } : list,
    ));
  };

  const patch = (partial: Partial<UserList>) => {
    if (!open) return;
    patchList(open.id, partial);
  };

  const patchItem = (listId: string, itemId: string, next: ListItem) => {
    persist(lists.map((list) => {
      if (list.id !== listId) return list;
      return {
        ...list,
        updatedAt: Date.now(),
        items: list.items.map((row) => (row.id === itemId ? next : row)),
      };
    }));
  };

  const addItem = () => {
    if (!open || !draft.trim()) return;
    patch({ items: [...open.items, { id: newId("i"), text: draft.trim(), checked: false }] });
    setDraft("");
  };

  const closeWhy = () => {
    setWhyItemId(null);
    setWhyFresh(false);
  };

  const rememberShowChecked = (listId: string, on: boolean) => {
    setShowCheckedByList((prev) => (prev[listId] === on ? prev : { ...prev, [listId]: on }));
  };

  const clearShowCheckedIfEmpty = (listId: string, items: ListItem[]) => {
    if (countCheckedItems(items) === 0) rememberShowChecked(listId, false);
  };

  const deleteItem = (itemId: string) => {
    if (!open) return;
    const nextItems = open.items.filter((row) => row.id !== itemId);
    patch({ items: nextItems });
    clearShowCheckedIfEmpty(open.id, nextItems);
    if (whyItemId === itemId) closeWhy();
  };

  const deleteList = (id: string) => {
    const next = lists.filter((l) => l.id !== id);
    persist(next);
    if (openId === id) {
      setOpenId(null);
      closeWhy();
    }
    setDeleteId(null);
    setMenuId(null);
  };

  const toggleCheck = (item: ListItem) => {
    if (!open) return;
    if (item.checked) {
      const nextItem = clearCheckOff(item);
      patchItem(open.id, item.id, nextItem);
      clearShowCheckedIfEmpty(
        open.id,
        open.items.map((row) => (row.id === item.id ? nextItem : row)),
      );
      if (whyItemId === item.id) closeWhy();
      return;
    }
    const next = markChecked(item, Date.now());
    patchItem(open.id, item.id, next);
    if (listAsksReason(open) && meta?.checks) {
      setWhyItemId(item.id);
      setWhyFresh(true);
    }
  };

  const saveWhy = (payload: WhySheetSave) => {
    if (!open || !whyItemId) return;
    const item = open.items.find((row) => row.id === whyItemId);
    if (!item) {
      closeWhy();
      return;
    }
    patchItem(open.id, item.id, applyCheckOff(item, {
      checkReason: payload.checkReason,
      checkNote: payload.checkNote,
      website: payload.website,
      checkedAt: item.checkedAt ?? Date.now(),
    }));
    closeWhy();
  };

  const skipWhy = () => {
    closeWhy();
  };

  const cancelWhy = () => {
    if (open && whyItemId && whyFresh) {
      const item = open.items.find((row) => row.id === whyItemId);
      if (item?.checked) {
        const nextItem = clearCheckOff(item);
        patchItem(open.id, item.id, nextItem);
        clearShowCheckedIfEmpty(
          open.id,
          open.items.map((row) => (row.id === item.id ? nextItem : row)),
        );
      }
    }
    closeWhy();
  };

  const exportCheckOffNotes = async (list: UserList) => {
    setExportMsg(null);
    const folderUri = getSaveState().folderUri;
    if (!folderUri) {
      setExportMsg("Set up the save folder first.");
      return;
    }
    const exportedAt = Date.now();
    const payload = buildReasonsExport(list, exportedAt);
    const fileName = reasonsExportFileName(list, exportedAt);
    try {
      const uri = await writeUnderAppFolder(
        folderUri,
        LISTS_SAVE,
        [REASONS_EXPORT_SUBDIR],
        fileName,
        JSON.stringify(payload) + "\n",
      );
      const shared = await shareDocument(uri, "application/json", "Export check-off notes");
      if (!shared) setExportMsg("Saved, but the share sheet didn't open.");
    } catch (e) {
      setExportMsg(e instanceof Error ? e.message : "Couldn't export notes.");
    }
  };

  const whyItem = open && whyItemId ? open.items.find((row) => row.id === whyItemId) ?? null : null;
  const showChecked = open ? !!showCheckedByList[open.id] : false;
  const hideChecked = !!(open && meta && hidesCheckedByDefault(open.kind) && !showChecked);
  const editorItems = open
    ? visibleListItems(open.items, { hideChecked, pendingWhyId: whyItemId })
    : [];
  const checkedCount = open ? countCheckedItems(open.items) : 0;
  const showCheckedToggle = !!(
    open &&
    shouldShowCheckedToggle(open.kind, open.items, { showChecked, pendingWhyId: whyItemId })
  );

  // Filter chips: All + one per list type that has lists.
  const filters = useMemo(() => {
    const counts = new Map<TemplateId, { label: string; glyph: string; n: number }>();
    for (const list of lists) {
      const t = templateForList(list);
      const row = counts.get(t.id) ?? { label: t.label, glyph: t.glyph, n: 0 };
      row.n++;
      counts.set(t.id, row);
    }
    return [...counts.entries()].map(([id, v]) => ({ id, ...v }));
  }, [lists]);
  const activeFilter: Filter = filter !== "all" && filters.some((f) => f.id === filter) ? filter : "all";
  const shownLists = activeFilter === "all" ? lists : lists.filter((l) => templateForList(l).id === activeFilter);

  const renderCard = (list: UserList) => {
    const t = templateForList(list);
    const isDeleting = deleteId === list.id;
    return (
      <View key={list.id} style={styles.card}>
        <Pressable
          onPress={() => { setOpenId(list.id); setDeleteId(null); setMenuId(null); }}
          style={styles.cardHeader}
          testID={`lists-open-${list.id}`}
        >
          <View style={styles.glyphBox}>
            <Text style={[styles.glyphText, { color: LIST_KIND_META[list.kind].accent }]}>{t.glyph}</Text>
          </View>
          <View style={styles.cardTitles}>
            <Text style={styles.cardTitle} numberOfLines={2}>{list.title || t.label}</Text>
            <Text style={styles.cardMeta} numberOfLines={1}>
              {t.id === list.kind ? formatListCardMeta(list) : `${t.label} · ${formatListCardMeta(list).split(" · ")[1] ?? ""}`}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              const next = menuId === list.id ? null : list.id;
              setMenuId(next);
              setDeleteId(null);
              setExportMsg(null);
            }}
            hitSlop={8}
            style={styles.iconBtn}
            accessibilityLabel="List options"
            testID={`lists-menu-${list.id}`}
          >
            <Feather name="more-vertical" size={22} color={colors.textSecondary} />
          </Pressable>
        </Pressable>

        {menuId === list.id ? (
          <View style={styles.menu}>
            {LIST_KIND_META[list.kind].checks ? (
              <>
                <View style={styles.menuRow}>
                  <Text style={styles.menuLabel}>Ask why when checking off</Text>
                  <Switch
                    value={listAsksReason(list)}
                    onValueChange={(on) => patchList(list.id, { askReason: on })}
                    trackColor={{ false: colors.trackOff, true: colors.teal }}
                    thumbColor={colors.thumbOn}
                    testID={`lists-ask-reason-${list.id}`}
                  />
                </View>
                <Pressable
                  onPress={() => void exportCheckOffNotes(list)}
                  style={styles.menuAction}
                  testID={`lists-export-reasons-${list.id}`}
                >
                  <Feather name="share" size={20} color={colors.teal} />
                  <Text style={styles.menuActionText}>Export check-off notes</Text>
                </Pressable>
              </>
            ) : null}
            {exportMsg && menuId === list.id ? <Text style={styles.menuMsg}>{exportMsg}</Text> : null}
            {isDeleting ? (
              <View style={styles.deleteRow}>
                <Text style={styles.deletePrompt}>Delete this list?</Text>
                <View style={styles.deleteBtns}>
                  <Pressable onPress={() => deleteList(list.id)} style={styles.deleteBtn}>
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </Pressable>
                  <Pressable onPress={() => setDeleteId(null)} style={styles.cancelBtn}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable onPress={() => setDeleteId(list.id)} style={styles.menuAction}>
                <Feather name="trash-2" size={20} color={colors.danger} />
                <Text style={styles.deleteText}>Delete list</Text>
              </Pressable>
            )}
          </View>
        ) : null}
      </View>
    );
  };

  const renderEditor = (list: UserList) => {
    const t = templateForList(list);
    const m = LIST_KIND_META[list.kind];
    const ordered = isOrderedKind(list.kind);
    return (
      <>
        <View style={styles.header}>
          <Pressable onPress={() => { setOpenId(null); closeWhy(); }} hitSlop={8} style={styles.iconBtn} accessibilityLabel="Back to lists" testID="lists-back">
            <Feather name="arrow-left" size={26} color={colors.text} />
          </Pressable>
          <TextInput
            value={list.title}
            onChangeText={(title) => patch({ title })}
            placeholder={t.label}
            placeholderTextColor={colors.textTertiary}
            style={styles.titleInput}
            testID="lists-title"
          />
        </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.lg }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.editorTop}>
            <Text style={[styles.typeTag, { color: m.accent }]}>{t.glyph}  {t.label}</Text>
            <Text style={styles.hint}>{t.hint}</Text>
          </View>

          {list.kind === "numbers" ? (
            <View style={styles.totalRow} testID="lists-numbers-total">
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={[styles.totalValue, { color: m.accent }]}>{formatSignedTotal(sumNumberItems(list.items))}</Text>
            </View>
          ) : null}

          <View style={styles.itemsCard}>
            {editorItems.length === 0 ? (
              <Text style={styles.itemsEmpty}>Nothing here yet. Add the first item below.</Text>
            ) : null}
            {editorItems.map((item, idx) => {
              const parsed = list.kind === "numbers" ? parseNumberLine(item.text) : null;
              const isNote = list.kind === "numbers" && parsed == null;
              const reasonLine = formatReasonLine(item);
              const realIndex = list.items.findIndex((row) => row.id === item.id);
              return (
                <View key={item.id} style={[styles.row, idx > 0 && styles.rowDivider]}>
                  {list.kind === "numbers" ? (
                    <Text style={[styles.num, { color: isNote ? colors.textTertiary : m.accent }]}>
                      {isNote ? "·" : (parsed ?? 0) < 0 ? "−" : "+"}
                    </Text>
                  ) : m.checks ? (
                    <Pressable
                      onPress={() => toggleCheck(item)}
                      hitSlop={8}
                      style={[styles.check, item.checked && { backgroundColor: m.accent, borderColor: m.accent }]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: item.checked }}
                      testID={`lists-check-${item.id}`}
                    >
                      {item.checked ? <Feather name="check" size={20} color={colors.textInverse} /> : null}
                    </Pressable>
                  ) : list.kind === "simple" ? (
                    <Text style={[styles.num, { color: colors.textTertiary }]}>•</Text>
                  ) : (
                    <Text style={[styles.num, { color: m.accent }]}>{idx + 1}.</Text>
                  )}
                  <View style={styles.itemCol}>
                    <Text style={[styles.itemText, item.checked && styles.done, isNote && styles.noteText]}>
                      {item.text}
                    </Text>
                    {reasonLine ? (
                      <Pressable
                        onPress={() => {
                          setWhyItemId(item.id);
                          setWhyFresh(false);
                        }}
                        testID={`lists-reason-${item.id}`}
                      >
                        <Text style={styles.reasonLine}>{reasonLine}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {list.kind === "numbers" && isNote ? <Text style={styles.noteTag}>note</Text> : null}
                  {ordered ? (
                    <View style={styles.moveCol}>
                      <Pressable
                        onPress={() => moveRow(realIndex, -1)}
                        disabled={realIndex <= 0}
                        hitSlop={4}
                        style={[styles.moveBtn, realIndex <= 0 && styles.moveOff]}
                        accessibilityLabel="Move up"
                        testID={`lists-up-${item.id}`}
                      >
                        <Feather name="chevron-up" size={22} color={colors.textSecondary} />
                      </Pressable>
                      <Pressable
                        onPress={() => moveRow(realIndex, 1)}
                        disabled={realIndex >= list.items.length - 1}
                        hitSlop={4}
                        style={[styles.moveBtn, realIndex >= list.items.length - 1 && styles.moveOff]}
                        accessibilityLabel="Move down"
                        testID={`lists-down-${item.id}`}
                      >
                        <Feather name="chevron-down" size={22} color={colors.textSecondary} />
                      </Pressable>
                    </View>
                  ) : null}
                  <Pressable onPress={() => deleteItem(item.id)} hitSlop={8} style={styles.removeBtn} accessibilityLabel="Remove item">
                    <Feather name="x" size={20} color={colors.textTertiary} />
                  </Pressable>
                </View>
              );
            })}
          </View>

          <View style={styles.addRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={list.kind === "numbers" ? "+12 or −5…" : "Add an item…"}
              placeholderTextColor={colors.textTertiary}
              style={styles.field}
              onSubmitEditing={addItem}
              blurOnSubmit={false}
              testID="lists-item-input"
            />
            <Pressable onPress={addItem} style={styles.addBtn} accessibilityLabel="Add item" testID="lists-add-item">
              <Feather name="plus" size={26} color={colors.textInverse} />
            </Pressable>
          </View>

          {showCheckedToggle ? (
            <Pressable
              onPress={() => rememberShowChecked(list.id, !showChecked)}
              style={styles.ghostBtn}
              testID="lists-show-checked"
            >
              <Text style={styles.ghostBtnText}>{showCheckedToggleLabel(showChecked, checkedCount)}</Text>
            </Pressable>
          ) : null}

          {list.template === "routine" && checkedCount > 0 ? (
            <Pressable onPress={resetOpen} style={styles.ghostBtn} testID="lists-reset-checks">
              <Text style={styles.ghostBtnText}>Reset checks ({checkedCount})</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="lists-screen">
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {open ? (
          renderEditor(open)
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Text style={styles.title}>Mega List</Text>
                <Text style={styles.lead}>Not only to-dos.</Text>
              </View>
              <Pressable
                onPress={() => router.push("/settings")}
                style={styles.iconBtn}
                hitSlop={8}
                accessibilityLabel="Settings"
                testID="lists-settings"
              >
                <Feather name="settings" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.pad}>
              <Pressable onPress={() => setNewOpen(true)} style={styles.newBtn} testID="lists-new">
                <Feather name="plus" size={24} color={colors.textInverse} />
                <Text style={styles.newBtnText}>New list</Text>
              </Pressable>
            </View>

            {filters.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterScroll}
                contentContainerStyle={styles.filters}
              >
                {[{ id: "all" as Filter, label: "All", glyph: "", n: lists.length }, ...filters].map((f) => {
                  const on = activeFilter === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => setFilter(f.id)}
                      style={[styles.chip, on && styles.chipOn]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      testID={`lists-filter-${f.id}`}
                    >
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>
                        {f.glyph ? `${f.glyph} ` : ""}{f.label} {f.n}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.lg }]}
              keyboardShouldPersistTaps="handled"
            >
              {lists.length === 0 ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyTitle}>No lists yet</Text>
                  <Text style={styles.emptyText}>Tap New list to start a checklist, shopping list, packing list, and more.</Text>
                </View>
              ) : null}
              {shownLists.map(renderCard)}
            </ScrollView>
          </>
        )}
      </KeyboardAvoidingView>
      <NewListSheet visible={newOpen} onCreate={createList} onCancel={() => setNewOpen(false)} />
      <WhySheet
        visible={whyItem != null}
        item={whyItem}
        onSave={saveWhy}
        onSkip={skipWhy}
        onCancel={cancelWhy}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%", backgroundColor: colors.background },
  fill: { flex: 1, width: "100%" },
  scroll: { flex: 1, width: "100%" },
  pad: { width: "100%", paddingHorizontal: spacing.md, paddingBottom: spacing.sm },

  header: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  headerLeft: { flex: 1, minWidth: 0 },
  title: { color: colors.text, ...typography.title },
  lead: { color: colors.textTertiary, ...typography.meta },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", flexShrink: 0 },

  newBtn: {
    width: "100%",
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.teal,
    borderRadius: radii.md,
  },
  newBtnText: { color: colors.textInverse, fontSize: 20, fontWeight: "800" },

  filterScroll: { flexGrow: 0, width: "100%" },
  filters: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: 8, alignItems: "center" },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { borderColor: colors.teal, backgroundColor: colors.tealMuted },
  chipText: { color: colors.textSecondary, fontSize: 18, fontWeight: "600" },
  chipTextOn: { color: colors.text, fontWeight: "800" },

  body: { width: "100%", paddingHorizontal: spacing.md, paddingTop: 2, gap: 10 },

  empty: { width: "100%", alignItems: "center", paddingTop: spacing.xl, gap: spacing.sm },
  emptyTitle: { color: colors.text, ...typography.heading, textAlign: "center" },
  emptyText: { color: colors.textSecondary, ...typography.body, textAlign: "center" },

  card: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: "hidden",
  },
  cardHeader: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingLeft: 14, paddingRight: 4 },
  glyphBox: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceHighlight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  glyphText: { color: colors.teal, fontSize: 20, fontWeight: "700" },
  cardTitles: { flex: 1, minWidth: 0 },
  cardTitle: { color: colors.text, fontSize: 20, lineHeight: 26, fontWeight: "700" },
  cardMeta: { color: colors.textSecondary, ...typography.meta },

  menu: { borderTopWidth: 1, borderColor: colors.borderSubtle, paddingHorizontal: 14, paddingVertical: 8, gap: 4 },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  menuLabel: { color: colors.text, ...typography.body, flex: 1, flexShrink: 1 },
  menuAction: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  menuActionText: { color: colors.text, ...typography.body, flexShrink: 1 },
  menuMsg: { color: colors.gold, ...typography.meta },
  deleteRow: { gap: 8, paddingVertical: 6 },
  deletePrompt: { color: colors.text, ...typography.body },
  deleteBtns: { flexDirection: "row", gap: 10 },
  deleteBtn: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.dangerMuted, borderWidth: 1, borderColor: colors.dangerOutline },
  deleteBtnText: { color: colors.danger, fontSize: 20, fontWeight: "800" },
  deleteText: { color: colors.danger, ...typography.body },
  cancelBtn: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  cancelBtnText: { color: colors.textSecondary, fontSize: 20, fontWeight: "700" },

  titleInput: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
    paddingVertical: 6,
  },
  editorTop: { gap: 2 },
  typeTag: { color: colors.teal, fontSize: 18, fontWeight: "700" },
  hint: { color: colors.textSecondary, ...typography.meta },

  totalRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  totalLabel: { color: colors.textSecondary, ...typography.body },
  totalValue: { color: colors.teal, fontSize: 28, fontWeight: "800", fontVariant: ["tabular-nums"] },

  itemsCard: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 12,
  },
  itemsEmpty: { color: colors.textTertiary, ...typography.body, paddingVertical: 14 },
  row: { width: "100%", flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  rowDivider: { borderTopWidth: 1, borderColor: colors.borderSubtle },
  check: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.textTertiary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  checkOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  num: { fontWeight: "800", minWidth: 30, fontSize: 20, lineHeight: 28, flexShrink: 0, textAlign: "center" },
  itemCol: { flex: 1, flexShrink: 1, minWidth: 0, gap: 2 },
  itemText: { color: colors.text, ...typography.body, flexShrink: 1 },
  reasonLine: { color: colors.textTertiary, fontSize: 18, lineHeight: 24, flexShrink: 1 },
  noteText: { color: colors.textTertiary },
  noteTag: { color: colors.textTertiary, fontSize: 16, fontWeight: "700", flexShrink: 0 },
  done: { textDecorationLine: "line-through", color: colors.textTertiary },
  moveCol: { flexShrink: 0 },
  moveBtn: { width: 36, height: 30, alignItems: "center", justifyContent: "center" },
  moveOff: { opacity: 0.25 },
  removeBtn: { width: 36, height: 44, alignItems: "center", justifyContent: "center", flexShrink: 0 },

  ghostBtn: {
    width: "100%",
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ghostBtnText: { color: colors.teal, fontSize: 20, lineHeight: 28, fontWeight: "700", textAlign: "center", flexShrink: 1 },
  addRow: { width: "100%", flexDirection: "row", alignItems: "center", gap: 8 },
  field: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: 20,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addBtn: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.teal,
    flexShrink: 0,
  },
});
