// What the TypeScript version says of a set of texts, for the Python and C++ tests to hold their versions to.
// Each line: the text and the result, both as hexadecimal UTF-8, with places counted as the language counts them.
// Needs `pnpm build` and rust/models/m.bin.gz; no other data. usage: node scripts/native-vectors.mjs <points|bytes> out.txt
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { furigana, read, readModel, rubyHtml, split } from "../dist/index.js";

const [unit, out] = process.argv.slice(2);
if (unit !== "points" && unit !== "bytes") throw new Error("usage: native-vectors.mjs <points|bytes> out.txt");
const root = new URL("../", import.meta.url);
const model = readModel(gunzipSync(readFileSync(new URL("rust/models/m.bin.gz", root))));

const texts = [
  "東京都に住む",
  "図書館で日本人の可能性を調べた。",
  "一昨日、私は三本の傘を1,500円で買いました。",
  // Outside the basic plane, where the languages count differently.
  "𠮷野家で𩸽を食べた。",
  "😀東京へ行く👨‍👩‍👧‍👦🇯🇵🇨🇦1️⃣です🏽。",
  "𛀁と丽と🈂を書く",
  "ﾊﾝｶｸｶﾞﾅとＡＢＣとabc123",
  "か\u3099っこう、Gu\u0308nter さん",
  "한글と中文とрусский",
  " \u3000空白\n改行\tタブ ",
  "<a href=\"x\">&'</a>を読む",
  "nul\u0000の後",
];
// The words the rules name, side by side.
const words = [];
for (const file of ["everyday.ts", "numbers.ts", "read.ts"]) {
  words.push(...(readFileSync(new URL(`src/${file}`, root), "utf8").match(/[ぁ-ヿ㐀-鿿々]+/g) ?? []));
}
const others = ["1", "２", "10", "三", "百", "本", "人", "日", "は", "を", "の", "が", "に", "。", "、", " ", "𠮷", "😀", "a", "Z"];
let state = 1;
const next = (n) => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return Math.floor((state / 2 ** 32) * n);
};
for (let i = 0; i < 3000; i++) {
  let text = "";
  for (let n = 1 + next(10); n > 0; n--) {
    const list = next(3) === 0 ? others : words;
    text += list[next(list.length)];
  }
  texts.push(text);
}

const count = (text) => (unit === "bytes" ? Buffer.byteLength(text, "utf8") : [...text].length);
const lines = texts.map((text) => {
  const at = (offset) => count(text.slice(0, offset));
  let said = "";
  for (const units of ["short", "long"]) {
    const found = split(model, text, { units });
    for (const w of found) {
      said += `${w.surface}|${at(w.start)}|${at(w.end)}|${w.reading}|${w.base}|${w.pos}|${w.known}\x1f`;
    }
    said += "\x1e";
    for (const script of ["hiragana", "katakana", "latin"]) said += `${read(text, found, { script })}\x1e`;
    const parts = furigana(text, found);
    for (const p of parts) said += `${p.text}|${at(p.start)}|${at(p.end)}|${p.reading ?? ""}\x1f`;
    said += `\x1e${rubyHtml(parts)}\x1e`;
  }
  return `${Buffer.from(text, "utf8").toString("hex")}\t${Buffer.from(said, "utf8").toString("hex")}`;
});
writeFileSync(out, `${lines.join("\n")}\n`);
console.log(`${lines.length} texts`);
