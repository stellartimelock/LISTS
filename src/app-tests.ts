// Shared overwrite guard tests. Apps append their own files from package.json.
import assert from "node:assert/strict";

import { assessOverwrite } from "./save/overwrite";

const ok = assessOverwrite(null, '{"trips":[1]}');
assert.equal(ok.allow, true);

const empty = assessOverwrite('{"trips":[1,2,3]}', '{"trips":[]}');
assert.equal(empty.allow, false);
assert.equal(empty.reason, "empty_over_full");

console.log("overwrite tests ok");

import { emptyList, importTaskNotes } from "./lists/model";
import { LISTS_SAVE } from "./lists/save-config";

const packing = emptyList("packing");
if (packing.kind !== "packing") throw new Error("kind");
const imported = importTaskNotes({ xlm_files_plain_v1: [{ kind: "task", title: "Errands", items: [{ text: "Call", checked: false }] }] });
if (imported[0].kind !== "checklist") throw new Error("import");
console.log("lists kinds ok");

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
