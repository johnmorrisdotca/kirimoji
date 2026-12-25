// Writes rust/src/tables.rs: the Unicode facts the TypeScript version gets from its engine, asked of this engine, so
// that both answer alike. usage: node scripts/rust-tables.mjs
import { writeFileSync } from "node:fs";

const all = [];
for (let c = 0; c <= 0x10ffff; c++) if (c < 0xd800 || c > 0xdfff) all.push(c);
const hex = (c) => `0x${c.toString(16).toUpperCase()}`;

function ranges(pattern) {
  const out = [];
  for (const c of all) {
    if (!pattern.test(String.fromCodePoint(c))) continue;
    const last = out.at(-1);
    if (last && last[1] === c - 1) last[1] = c;
    else out.push([c, c]);
  }
  return out;
}
const rangeTable = (name, pattern) =>
  `pub(crate) static ${name}: &[(u32, u32)] = &[\n${ranges(pattern)
    .map(([a, b]) => `    (${hex(a)}, ${hex(b)}),`)
    .join("\n")}\n];\n`;

const hangul = (c) => c >= 0xac00 && c <= 0xd7a3;
const points = (s) => Array.from(s, (c) => c.codePointAt(0));
const literal = (s) => `"${points(s).map((c) => `\\u{${c.toString(16)}}`).join("")}"`;

function decompositions(name, form) {
  const rows = [];
  for (const c of all) {
    if (hangul(c)) continue;
    const s = String.fromCodePoint(c);
    const d = s.normalize(form);
    if (d !== s) rows.push(`    (${hex(c)}, ${literal(d)}),`);
  }
  return `pub(crate) static ${name}: &[(u32, &str)] = &[\n${rows.join("\n")}\n];\n`;
}

// The order of combining marks. No engine gives the class itself, only what it does: two marks change places when the
// first has the higher class. U+0334 has the lowest class there is and U+0345 the highest.
const swaps = (a, b) => (a + b).normalize("NFD") === b + a && a !== b;
const marks = all
  .map((c) => String.fromCodePoint(c))
  .filter((s) => s.normalize("NFD") === s && (swaps("\u0345", s) || swaps(s, "\u0334")));
for (const s of ["\u0334", "\u0345"]) if (!marks.includes(s)) marks.push(s);
marks.sort((a, b) => (swaps(a, b) ? 1 : swaps(b, a) ? -1 : 0));
const classes = [];
let rank = 1;
for (let i = 0; i < marks.length; i++) {
  // Sorted by the pairs, so a change of class shows between neighbours.
  if (i > 0 && swaps(marks[i], marks[i - 1])) rank++;
  classes.push([marks[i].codePointAt(0), rank]);
}
classes.sort((a, b) => a[0] - b[0]);
const classTable = `pub(crate) static CLASSES: &[(u32, u8)] = &[\n${classes.map(([c, r]) => `    (${hex(c)}, ${r}),`).join("\n")}\n];\n`;

const pairs = [];
for (const c of all) {
  if (hangul(c)) continue;
  const s = String.fromCodePoint(c);
  const d = Array.from(s.normalize("NFD"));
  if (d.length < 2 || s.normalize("NFC") !== s) continue;
  const last = d.pop();
  const first = Array.from(d.join("").normalize("NFC"));
  if (first.length !== 1 || (first[0] + last).normalize("NFC") !== s) continue;
  pairs.push([first[0].codePointAt(0), last.codePointAt(0), c]);
}
pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const pairTable = `pub(crate) static PAIRS: &[(u32, u32, u32)] = &[\n${pairs.map((p) => `    (${p.map(hex).join(", ")}),`).join("\n")}\n];\n`;

const out = [
  `// Made by scripts/rust-tables.mjs with Unicode ${process.versions.unicode}. Do not edit.\n`,
  rangeTable("MARK", /\p{M}/u),
  rangeTable("HAN", /\p{sc=Han}/u),
  rangeTable("HIRAGANA", /\p{sc=Hiragana}/u),
  rangeTable("KATAKANA", /\p{sc=Katakana}/u),
  rangeTable("NUMBER", /\p{N}/u),
  rangeTable("PICTOGRAPHIC", /\p{Extended_Pictographic}/u),
  decompositions("CANONICAL", "NFD"),
  decompositions("COMPATIBILITY", "NFKD"),
  classTable,
  pairTable,
].join("\n");
writeFileSync(new URL("../rust/src/tables.rs", import.meta.url), out);
console.log(`marks ${marks.length}, classes ${rank}, pairs ${pairs.length}, ${out.length} bytes`);
