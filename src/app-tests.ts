// Shared overwrite guard tests. Apps append their own files from package.json.
import assert from "node:assert/strict";

import { assessOverwrite } from "./save/overwrite";

const ok = assessOverwrite(null, '{"trips":[1]}');
assert.equal(ok.allow, true);

const empty = assessOverwrite('{"trips":[1,2,3]}', '{"trips":[]}');
assert.equal(empty.allow, false);
assert.equal(empty.reason, "empty_over_full");

console.log("overwrite tests ok");

import {
  applyCheckOff,
  clearCheckOff,
  coerceListItem,
  coerceUserList,
  countCheckedItems,
  emptyList,
  formatListCardMeta,
  formatReasonLine,
  formatSignedTotal,
  hidesCheckedByDefault,
  importTaskNotes,
  isValidWebsite,
  listAsksReason,
  LIST_KIND_META,
  markChecked,
  normalizeWebsite,
  parseNumberLine,
  shouldShowCheckedToggle,
  showCheckedToggleLabel,
  SIGNED_MINUS,
  sumNumberItems,
  visibleListItems,
} from "./lists/model";
import { buildReasonsExport, REASONS_EXPORT_FORMAT, REASONS_EXPORT_SUBDIR } from "./lists/export-reasons";
import { LISTS_SAVE } from "./lists/save-config";

const packing = emptyList("packing");
if (packing.kind !== "packing") throw new Error("kind");
const numbered = emptyList("numbered");
if (numbered.kind !== "numbered") throw new Error("numbered kind");
if (numbered.title !== "Numbered") throw new Error("numbered title");
const numbers = emptyList("numbers");
if (numbers.kind !== "numbers") throw new Error("numbers kind");
if (numbers.title !== "Numbers") throw new Error("numbers title");
if (LIST_KIND_META.numbered.hint !== "Steps in order.") throw new Error("numbered hint");
if (!LIST_KIND_META.numbers.hint.includes("Running total")) throw new Error("numbers hint");
const imported = importTaskNotes({ xlm_files_plain_v1: [{ kind: "task", title: "Errands", items: [{ text: "Call", checked: false }] }] });
if (imported[0].kind !== "checklist") throw new Error("import");
console.log("lists kinds ok");

assert.equal(parseNumberLine("+12"), 12);
assert.equal(parseNumberLine("-5"), -5);
assert.equal(parseNumberLine("−5"), -5);
assert.equal(parseNumberLine("1,234.50"), 1234.5);
assert.equal(parseNumberLine("$12"), 12);
assert.equal(parseNumberLine("+$12.50"), 12.5);
assert.equal(parseNumberLine("-$1,000"), -1000);
assert.equal(parseNumberLine("12."), 12);
assert.equal(parseNumberLine(".5"), 0.5);
assert.equal(parseNumberLine("rain delay"), null);
assert.equal(parseNumberLine("12 dinner"), null);
assert.equal(parseNumberLine(""), null);
assert.equal(
  sumNumberItems([{ text: "+12" }, { text: "-5" }, { text: "note" }, { text: "$1,234.50" }]),
  1241.5,
);
assert.equal(formatSignedTotal(0), "0");
assert.equal(formatSignedTotal(12), "+12");
assert.equal(formatSignedTotal(-5), `${SIGNED_MINUS}5`);
assert.equal(formatSignedTotal(12.5), "+12.50");
assert.equal(formatSignedTotal(1234.5), "+1,234.50");
assert.equal(formatSignedTotal(-1000), `${SIGNED_MINUS}1,000`);
console.log("numbers running total ok");

assert.equal(LISTS_SAVE.rootFolder, "OS");
assert.equal(LISTS_SAVE.appFolder, "Lists");
assert.equal(LISTS_SAVE.type, "lists");
assert.equal(LISTS_SAVE.fileName, "Lists.json");
assert.equal(LISTS_SAVE.format, "stellar-lists");
assert.equal(REASONS_EXPORT_SUBDIR, "exports");
console.log("lists save path ok");

import { typography } from "./theme/layout";

assert.equal(typography.body.fontSize, 20);
assert.equal(typography.body.lineHeight, 28);
console.log("body type fit ok");

import { Branding } from "./branding";

assert.equal(Branding.BYLINE, "Mega List by StellarTimeLock");
console.log("branding byline ok");

import { outcomeFromWalletPick } from "./auth/wallet-key-picker";
import {
  formatAddedMessage,
  IMPORT_LISTS_INITIAL_FOLDER,
  mergeImportedLists,
  parseStellarListsJson,
} from "./lists/import-lists";
import type { UserList } from "./lists/model";

const SEED_OK = "SADQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQP54X";
const cancelled = outcomeFromWalletPick({ resultCode: 0, requestId: "a", extra: { requestId: "a" } });
assert.equal(cancelled.status, "cancelled");
const walletErr = outcomeFromWalletPick({
  resultCode: 0,
  requestId: "a",
  extra: { requestId: "a", error: "Wallet refused that key." },
});
assert.equal(walletErr.status, "error");
if (walletErr.status === "error") assert.equal(walletErr.message, "Wallet refused that key.");
const mismatch = outcomeFromWalletPick({
  resultCode: -1,
  requestId: "sent",
  extra: { requestId: "other", secret: SEED_OK },
});
assert.equal(mismatch.status, "error");
const pickedOk = outcomeFromWalletPick({
  resultCode: -1,
  requestId: "sent",
  extra: { requestId: "sent", secret: SEED_OK },
});
assert.equal(pickedOk.status, "ok");
if (pickedOk.status === "ok") assert.equal(pickedOk.secretSeed, SEED_OK);
console.log("wallet pick requestId/error ok");

function sampleList(id: string, items: number): UserList {
  return {
    id,
    title: id,
    kind: "simple",
    createdAt: 1,
    updatedAt: 1,
    items: Array.from({ length: items }, (_, i) => ({ id: `${id}_i${i}`, text: `${id}-${i}`, checked: false })),
  };
}

const existing = [sampleList("keep", 2), sampleList("dup", 1)];
const incoming = [sampleList("dup", 9), sampleList("new", 3), sampleList("new", 3)];
const merged = mergeImportedLists(existing, incoming);
assert.equal(merged.addedLists, 1);
assert.equal(merged.addedItems, 3);
assert.equal(merged.lists.length, 3);
assert.equal(merged.lists[0], existing[0]);
assert.equal(merged.lists[1], existing[1]);
assert.equal(merged.lists[1]!.items.length, 1);
assert.equal(merged.lists[2]!.id, "new");
const again = mergeImportedLists(merged.lists, incoming);
assert.equal(again.addedLists, 0);
assert.equal(again.addedItems, 0);
assert.equal(again.lists.length, 3);

const wrapper = parseStellarListsJson(
  JSON.stringify({
    format: "stellar-lists",
    v: 1,
    writtenAt: 1,
    entries: { other_key: [{ id: "leave" }], stl_lists_v1: [sampleList("wrap", 2)] },
  }),
);
assert.equal(wrapper.ok, true);
if (wrapper.ok) assert.equal(wrapper.lists[0]?.id, "wrap");
const bare = parseStellarListsJson(JSON.stringify([sampleList("bare", 1)]));
assert.equal(bare.ok, true);
if (bare.ok) assert.equal(bare.lists[0]?.id, "bare");
assert.equal(parseStellarListsJson("{not json").ok, false);
assert.equal(parseStellarListsJson(JSON.stringify({ format: "stellar-lists", entries: {} })).ok, false);
assert.equal(parseStellarListsJson(JSON.stringify({ foo: 1 })).ok, false);
assert.equal(formatAddedMessage(2, 5), "Added 2 lists, 5 items");
assert.equal(IMPORT_LISTS_INITIAL_FOLDER, "StellarTimeLock backups/FlipSend");
console.log("import lists merge ok");

assert.equal(listAsksReason({ id: "list_azleads_tucson" }), true);
assert.equal(listAsksReason({ id: "list_azleads_tucson", askReason: false }), false);
assert.equal(listAsksReason({ id: "list_abc" }), false);
assert.equal(listAsksReason({ id: "list_abc", askReason: true }), true);
assert.equal(listAsksReason(emptyList("checklist")), false);

const oldItem = coerceListItem({ id: "i1", text: "Call", checked: true });
if (!oldItem) throw new Error("old item");
assert.deepEqual(oldItem, { id: "i1", text: "Call", checked: true });
assert.equal("checkReason" in oldItem, false);
assert.equal("checkNote" in oldItem, false);
assert.equal("website" in oldItem, false);
assert.equal("checkedAt" in oldItem, false);

const oldList = coerceUserList({
  id: "list_old",
  title: "Errands",
  kind: "checklist",
  createdAt: 1,
  updatedAt: 1,
  items: [{ id: "i1", text: "Call", checked: false }],
});
if (!oldList) throw new Error("old list");
assert.equal("askReason" in oldList, false);
assert.equal(listAsksReason(oldList), false);
assert.deepEqual(oldList.items[0], { id: "i1", text: "Call", checked: false });

const az = coerceUserList({ id: "list_azleads_1", title: "AZ", kind: "checklist", createdAt: 1, updatedAt: 1, items: [] });
if (!az) throw new Error("az list");
assert.equal(listAsksReason(az), true);

assert.equal(normalizeWebsite("example.com"), "https://example.com");
assert.equal(normalizeWebsite("https://ok.com"), "https://ok.com");
assert.equal(isValidWebsite("example.com"), true);
assert.equal(isValidWebsite("not a url"), false);
assert.equal(isValidWebsite(""), false);

const base = { id: "i2", text: "Joe's Pizza", checked: false };
const withReason = applyCheckOff(base, {
  checkReason: "website",
  website: "example.com",
  checkNote: "menu online",
  checkedAt: 42,
});
assert.equal(withReason.checked, true);
assert.equal(withReason.checkReason, "website");
assert.equal(withReason.website, "https://example.com");
assert.equal(withReason.checkNote, "menu online");
assert.equal(withReason.checkedAt, 42);
assert.equal(formatReasonLine(withReason), "Website: example.com · menu online");
const closed = applyCheckOff(base, { checkReason: "closed", checkedAt: 7 });
assert.equal(formatReasonLine(closed), "Permanently closed");
assert.equal("website" in closed, false);
const other = applyCheckOff(base, { checkReason: "other", checkNote: "left a voicemail", checkedAt: 8 });
assert.equal(formatReasonLine(other), "left a voicemail");

const skipped = markChecked(base, 9);
assert.equal(skipped.checked, true);
assert.equal(skipped.checkedAt, 9);
assert.equal("checkReason" in skipped, false);
assert.equal(formatReasonLine(skipped), null);

const cleared = clearCheckOff(withReason);
assert.deepEqual(cleared, { id: "i2", text: "Joe's Pizza", checked: false });
assert.equal("checkReason" in cleared, false);
assert.equal("checkNote" in cleared, false);
assert.equal("website" in cleared, false);
assert.equal("checkedAt" in cleared, false);
assert.equal(formatReasonLine(cleared), null);

const exportList: UserList = {
  id: "list_azleads_1",
  title: "AZ leads",
  kind: "checklist",
  createdAt: 1,
  updatedAt: 1,
  items: [
    withReason,
    skipped,
    { id: "i3", text: "Open", checked: false },
    { id: "i4", text: "Note only", checked: true, checkNote: "called twice", checkedAt: 11 },
  ],
};
const exported = buildReasonsExport(exportList, 99);
assert.equal(exported.format, REASONS_EXPORT_FORMAT);
assert.equal(exported.v, 1);
assert.equal(exported.exportedAt, 99);
assert.equal(exported.listId, "list_azleads_1");
assert.equal(exported.listTitle, "AZ leads");
assert.equal(exported.items.length, 2);
assert.deepEqual(exported.items[0], {
  id: "i2",
  text: "Joe's Pizza",
  checkReason: "website",
  checkNote: "menu online",
  website: "https://example.com",
  checkedAt: 42,
});
assert.deepEqual(exported.items[1], {
  id: "i4",
  text: "Note only",
  checkNote: "called twice",
  checkedAt: 11,
});
const roundTrip = JSON.parse(JSON.stringify({ id: "i1", text: "Call", checked: true })) as UserList["items"][number];
assert.equal("checkReason" in roundTrip, false);
console.log("check-off reasons ok");

assert.equal(hidesCheckedByDefault("checklist"), true);
assert.equal(hidesCheckedByDefault("packing"), true);
assert.equal(hidesCheckedByDefault("ranked"), false);
assert.equal(hidesCheckedByDefault("numbered"), false);
assert.equal(hidesCheckedByDefault("simple"), false);
assert.equal(hidesCheckedByDefault("numbers"), false);

const hideItems = [
  { id: "a", text: "Milk", checked: false },
  { id: "b", text: "Eggs", checked: true, checkReason: "closed" as const, checkedAt: 1 },
  { id: "c", text: "Bread", checked: true, checkNote: "store brand", checkedAt: 2 },
  { id: "d", text: "Butter", checked: false },
];
assert.equal(countCheckedItems(hideItems), 2);
assert.deepEqual(visibleListItems(hideItems, { hideChecked: true }).map((row) => row.id), ["a", "d"]);
assert.deepEqual(
  visibleListItems(hideItems, { hideChecked: true, pendingWhyId: "c" }).map((row) => row.id),
  ["a", "c", "d"],
);
assert.deepEqual(visibleListItems(hideItems, { hideChecked: false }).map((row) => row.id), ["a", "b", "c", "d"]);
assert.equal(hideItems.length, 4);
assert.equal(hideItems[1]?.checkReason, "closed");
assert.equal(hideItems[2]?.checkNote, "store brand");

const shown = visibleListItems(hideItems, { hideChecked: false });
const hiddenExport: UserList = {
  id: "list_hide",
  title: "Groceries",
  kind: "checklist",
  createdAt: 1,
  updatedAt: 1,
  items: hideItems,
};
const hiddenNotes = buildReasonsExport(hiddenExport, 50);
assert.equal(hiddenNotes.items.length, 2);
assert.equal(hiddenNotes.items[0]?.id, "b");
assert.equal(hiddenNotes.items[1]?.id, "c");
assert.equal(shown.length, 4);

assert.equal(
  formatListCardMeta({ kind: "checklist", items: hideItems }),
  "Checklist · 2/4",
);
assert.equal(
  formatListCardMeta({ kind: "checklist", items: [] }),
  "Checklist · 0 items",
);
assert.equal(
  formatListCardMeta({ kind: "simple", items: hideItems }),
  "Simple · 4 items",
);
assert.equal(
  formatListCardMeta({ kind: "simple", items: [{ id: "x", text: "One", checked: false }] }),
  "Simple · 1 item",
);
assert.equal(
  formatListCardMeta({
    kind: "numbers",
    items: [
      { id: "n1", text: "+12", checked: true },
      { id: "n2", text: "-5", checked: false },
      { id: "n3", text: "rain delay", checked: false },
    ],
  }),
  "Numbers · +7",
);
assert.equal(
  sumNumberItems([
    { text: "+12" },
    { text: "-5" },
    { text: "rain delay" },
  ]),
  7,
);
assert.equal(
  sumNumberItems(visibleListItems(
    [
      { id: "n1", text: "+12", checked: true },
      { id: "n2", text: "-5", checked: false },
    ],
    { hideChecked: true },
  )),
  -5,
);

const rankedRows = [
  { id: "r1", text: "Gold", checked: false },
  { id: "r2", text: "Silver", checked: true },
  { id: "r3", text: "Bronze", checked: false },
];
assert.deepEqual(
  visibleListItems(rankedRows, { hideChecked: true }).map((row, idx) => `${idx + 1}. ${row.text}`),
  ["1. Gold", "2. Bronze"],
);

assert.equal(showCheckedToggleLabel(false, 3), "Show checked (3)");
assert.equal(showCheckedToggleLabel(true, 3), "Hide checked (3)");
assert.equal(shouldShowCheckedToggle("checklist", hideItems, { showChecked: false }), true);
assert.equal(shouldShowCheckedToggle("checklist", hideItems, { showChecked: true }), true);
assert.equal(
  shouldShowCheckedToggle("checklist", hideItems, { showChecked: false, pendingWhyId: "b" }),
  true,
);
assert.equal(
  shouldShowCheckedToggle(
    "checklist",
    [{ id: "only", checked: true }],
    { showChecked: false, pendingWhyId: "only" },
  ),
  false,
);
assert.equal(shouldShowCheckedToggle("ranked", rankedRows, { showChecked: false }), false);
assert.equal(shouldShowCheckedToggle("checklist", [{ id: "o", checked: false }], { showChecked: false }), false);

const loadedHidden = coerceUserList(hiddenExport);
if (!loadedHidden) throw new Error("hidden list");
assert.equal(loadedHidden.items.length, 4);
assert.equal(loadedHidden.items.filter((row) => row.checked).length, 2);
assert.equal(loadedHidden.items[1]?.checkReason, "closed");
console.log("hide checked items ok");

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const decodeUriComponent = require("decode-uri-component") as (value: string) => string;
const uuid = require("uuid") as { v4: () => string };
const queryString = require("query-string") as {
  parse: (value: string) => Record<string, unknown>;
  stringify: (value: Record<string, unknown>) => string;
};
assert.equal(typeof decodeUriComponent, "function");
assert.equal(decodeUriComponent("a%20b"), "a b");
assert.equal(typeof uuid.v4, "function");
assert.match(uuid.v4(), /^[0-9a-f-]{36}$/i);
assert.equal(queryString.parse("?a=b%20c").a, "b c");
assert.equal(queryString.stringify({ a: "b c" }), "a=b%20c");
console.log("security overrides ok");

import { runPersistenceTests } from "./persistence-tests";

runPersistenceTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
