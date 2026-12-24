// The alignment of furigana against JmdictFurigana (CC BY-SA 4.0, from JMdict), a published list that says which
// kana stand over which characters of JMdict's words. Used to test only: nothing of it is in the package or the
// repository. Each word's own reading is given, so this measures the alignment and not the splitting.
// The file: JmdictFurigana.json of https://github.com/Doublevil/JmdictFurigana/releases, in data/jmdict-furigana/.
// usage: node furigana.mjs [examples]
import { readFileSync } from "node:fs";
import { furigana } from "../dist/index.js";
import { hiragana } from "../dist/kana.js";

const path = new URL("../data/jmdict-furigana/JmdictFurigana.json", import.meta.url);
const entries = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
const sum = { words: 0, same: 0, coarser: 0, wrong: 0 };
const wrong = [];
for (const { text, reading, furigana: theirs } of entries) {
  if (!/\p{sc=Han}/u.test(text)) continue;
  sum.words++;
  const ours = furigana(text, [{ surface: text, start: 0, end: text.length, reading, base: text, pos: "", known: true }]);
  // Where each of their parts starts, and what is over it.
  let at = 0;
  const parts = theirs.map(({ ruby, rt }) => {
    const part = { start: at, end: at + ruby.length, rt: rt ? hiragana(rt) : "", ruby };
    at = part.end;
    return part;
  });
  let right = true;
  let finer = false;
  for (const mine of ours) {
    const inside = parts.filter((p) => p.start < mine.end && p.end > mine.start);
    if (!mine.reading) {
      right &&= inside.every((p) => !p.rt);
      continue;
    }
    const whole = inside[0]?.start === mine.start && inside.at(-1)?.end === mine.end;
    right &&= whole && inside.map((p) => p.rt || hiragana(p.ruby)).join("") === mine.reading;
    finer ||= inside.filter((p) => p.rt).length > 1;
  }
  if (!right) {
    sum.wrong++;
    wrong.push(`${text} ${reading}: ${ours.map((p) => (p.reading ? `${p.text}(${p.reading})` : p.text)).join("")}`);
  } else if (finer) sum.coarser++;
  else sum.same++;
}
const percent = (n) => `${((100 * n) / sum.words).toFixed(2)}%`;
console.log(`${sum.words} words with kanji`);
console.log(`right: ${percent(sum.same + sum.coarser)} (the same parts ${percent(sum.same)}, one reading where the list has several ${percent(sum.coarser)})`);
console.log(`not as the list has it: ${sum.wrong} (${percent(sum.wrong)})`);
for (let i = 0; i < Number(process.argv[2] ?? 0); i++) console.log(wrong[Math.floor((i * wrong.length) / Number(process.argv[2]))]);
