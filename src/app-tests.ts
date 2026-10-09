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
  emptyList,
  formatSignedTotal,
  importTaskNotes,
  LIST_KIND_META,
  parseNumberLine,
  SIGNED_MINUS,
  sumNumberItems,
} from "./lists/model";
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
console.log("lists save path ok");

import { typography } from "./theme/layout";

assert.equal(typography.body.fontSize, 20);
assert.equal(typography.body.lineHeight, 28);
console.log("body type fit ok");

import { Branding } from "./branding";

assert.equal(Branding.BYLINE, "Mega List by StellarTimeLock");
console.log("branding byline ok");

import { runPersistenceTests } from "./persistence-tests";

runPersistenceTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
