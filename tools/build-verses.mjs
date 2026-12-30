#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Builds public/js/content/verses.js from a verse-per-line Bible text.
//
//   node tools/build-verses.mjs --corpus path/to/eng-engwebu.txt --vref path/to/vref.txt
//
// The verse text is never typed by hand. This script looks up every reference
// that content/scenes.js uses and copies the wording from the source file.
//
// SOURCE FORMAT (the eBible corpus, https://github.com/BibleNLP/ebible):
//   metadata/vref.txt          one reference per line, e.g. "GEN 1:1"
//   corpus/eng-engwebu.txt     the matching verse text on the same line number
//
// The game ships with the World English Bible Updated (WEBU), which is in the
// public domain. To use another translation, point --corpus at its file and
// change TRANSLATION below. Check the copyright of any translation you swap in.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allVerseRefs } from "../public/js/content/scenes.js";

const TRANSLATION = {
  id: "WEBU",
  name: "World English Bible (Updated)",
  note: "Public domain. worldenglish.bible",
};

// Long verses can be shortened. Each entry lists the pieces to keep, as
// [first words, last words]; null means "from the start" / "to the end".
// Dropped words are always marked with an ellipsis.
const EXCERPTS = {
  "Genesis 1:26": [[null, "after our likeness."]],
  "Genesis 1:28": [[null, "and subdue it."]],
  "Deuteronomy 30:19": [["I have set before you", "that you may live"]],
  "Joshua 24:15": [["choose today", "whom you will serve"], ["but as for me", null]],
  "John 8:44": [["He was a murderer", null]],
  "John 8:31-32": [["“If you remain", null]],
  "Revelation 12:9": [[null, "the deceiver of the whole world."]],
};

const BOOKS = {
  Genesis: "GEN", Exodus: "EXO", Numbers: "NUM", Deuteronomy: "DEU", Joshua: "JOS",
  Psalm: "PSA", Proverbs: "PRO", Ecclesiastes: "ECC", Isaiah: "ISA", Jeremiah: "JER",
  Matthew: "MAT", Mark: "MRK", Luke: "LUK", John: "JHN", Romans: "ROM",
  "1 Corinthians": "1CO", "2 Corinthians": "2CO", Galatians: "GAL", Ephesians: "EPH",
  Philippians: "PHP", Hebrews: "HEB", James: "JAS", "1 Peter": "1PE",
  "1 John": "1JN", Revelation: "REV",
};

const args = Object.fromEntries(
  process.argv.slice(2).join(" ").split("--").filter(Boolean).map((a) => a.trim().split(/\s+/)),
);
if (!args.corpus || !args.vref) {
  console.error("Usage: node tools/build-verses.mjs --corpus <text file> --vref <vref.txt>");
  process.exit(1);
}

const vref = fs.readFileSync(args.vref, "utf8").split("\n");
const lines = fs.readFileSync(args.corpus, "utf8").split("\n");
const lineOf = new Map(vref.map((r, i) => [r.trim(), i]));

function lookup(ref) {
  const m = ref.match(/^(.+?) (\d+):(\d+)(?:-(\d+))?$/);
  if (!m) throw new Error(`Cannot read reference "${ref}"`);
  const [, book, chapter, from, to] = m;
  const code = BOOKS[book];
  if (!code) throw new Error(`Unknown book "${book}" in "${ref}". Add it to BOOKS.`);
  const parts = [];
  for (let v = +from; v <= +(to || from); v++) {
    const i = lineOf.get(`${code} ${chapter}:${v}`);
    const t = i == null ? "" : lines[i].trim();
    if (!t) throw new Error(`No text found for ${code} ${chapter}:${v} (${ref})`);
    parts.push(t);
  }
  return parts.join(" ");
}

/** Keep only the listed pieces of a verse, marking every cut with "…". */
function excerpt(text, pieces, ref) {
  const out = [];
  for (const [first, last] of pieces) {
    const a = first == null ? 0 : text.indexOf(first);
    const b = last == null ? text.length : text.indexOf(last, Math.max(a, 0)) + last.length;
    if (a < 0 || (last != null && b < last.length)) throw new Error(`Excerpt words not found in ${ref}`);
    let piece = text.slice(a, b).trim();
    // Mark a start in mid-sentence. A piece that opens a quotation, or that
    // follows a full stop, is already a natural beginning.
    const before = text.slice(0, a).trimEnd().slice(-1);
    if (a > 0 && !piece.startsWith("“") && !/[.!?”’]/.test(before)) piece = "…" + piece;
    out.push({ piece, endsText: b >= text.length });
  }
  let joined = out.map((o) => o.piece).join(" ");
  const lastPiece = out[out.length - 1];
  if (!lastPiece.endsText && !/[.!?]$/.test(joined)) joined += "…";
  return joined.replace(/ …/g, "… ").replace(/…\s+…/g, "… ");
}

/** Tidy a passage that starts or stops in the middle of a sentence or a quotation. */
function tidy(text) {
  let t = text.trim();
  // A passage that ends on a comma, semicolon or dash trails off.
  t = t.replace(/[,;:—]+(”?)$/, "…$1");
  // A passage that begins in lower case began mid-sentence.
  if (/^[a-z]/.test(t)) t = "…" + t;
  // Balance double quotation marks left open or closed by the surrounding verses.
  const open = (t.match(/“/g) || []).length;
  const close = (t.match(/”/g) || []).length;
  if (close > open && t.endsWith("”")) t = t.slice(0, -1);
  else if (open > close) t += "”";
  return t;
}

const prettyRef = (ref) => ref.replace(/-/g, "–");

const verses = {};
for (const ref of allVerseRefs().sort()) {
  let text = lookup(ref);
  if (EXCERPTS[ref]) text = excerpt(text, EXCERPTS[ref], ref);
  verses[ref] = { ref: prettyRef(ref), text: tidy(text) };
}

const here = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.join(here, "../public/js/content/verses.js");
const body =
  `// GENERATED by tools/build-verses.mjs. Do not edit by hand.\n` +
  `// Text: ${TRANSLATION.name}. ${TRANSLATION.note}\n` +
  `// To change a verse, edit the reference in content/scenes.js and run: npm run verses\n\n` +
  `export const TRANSLATION = ${JSON.stringify(TRANSLATION, null, 2)};\n\n` +
  `export const VERSES = ${JSON.stringify(verses, null, 2)};\n\n` +
  `/** Look up a verse by the reference used in scenes.js. */\n` +
  `export const verse = (ref) => VERSES[ref] || { ref, text: "" };\n`;
fs.writeFileSync(outFile, body);
console.log(`Wrote ${Object.keys(verses).length} passages to ${path.relative(process.cwd(), outFile)}`);
