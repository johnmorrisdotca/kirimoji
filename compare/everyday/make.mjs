// Writes the everyday-text test: dev.tsv (to work on) and unseen.tsv (looked at once, at the end). Nothing here
// comes from what any splitter gives. Sources, which the header of each file repeats:
//   numbers, dates, counters, times, money: the standard readings, written out in numbers.mjs (check-gold.mjs
//   looks them up in JMdict: of the 146 it has, 4 differ, each another word written the same way)
//   well-known people, cities, stations: Wikidata (CC0 1.0), sources/*.csv, read 2026-12-24
//   common surnames and where to cut a full name: @johnmorrisdotca/nanori, from Wikidata (CC0 1.0)
//   katakana, recent and casual words: written for this file
// A line: kind, a tab, and a sentence in which {surface|reading,other reading} marks what is scored.
// usage: node make.mjs <path to nanori's src/data>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { casual, katakana } from "./hand.mjs";
import { counted, days, hundreds, money, months, times, weekdays } from "./numbers.mjs";

const items = [...counted(), ...days(), ...months(), ...weekdays(), ...times(), ...money(), ...hundreds()];

const nanori = process.argv[2];
const rows = ["surnames-core", "surnames-more"].flatMap((file) => {
  const source = readFileSync(`${nanori}/${file}.ts`, "utf8");
  return JSON.parse(source.match(/const data: string = (".*");/)[1]).split("\n");
});
const surnames = new Map();
for (const row of rows) {
  const [name, reading, count] = row.split("|");
  const list = surnames.get(name) ?? [];
  list.push({ reading: reading.replaceAll(".", ""), count: Number.parseInt(count, 36) });
  surnames.set(name, list);
}
const frame = (list, i) => list[i % list.length];

const csv = (name) =>
  readFileSync(new URL(`sources/${name}.csv`, import.meta.url), "utf8")
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .map((line) => line.split(","));
const hiragana = /^[ぁ-ゖー]+$/u;

// The commonest surnames, by people counted; any reading with a quarter or more of the top one's people is right.
const common = [...surnames]
  .map(([name, list]) => ({ name, list, total: list.reduce((a, r) => a + r.count, 0) }))
  .sort((a, b) => b.total - a.total || (a.name < b.name ? -1 : 1))
  .slice(0, 400);
const surnameFrames = [
  (t) => `${t}さんに電話した`,
  (t) => `担当は${t}です`,
  (t) => `昨日${t}君と話した`,
  (t) => `${t}先生の授業`,
  (t) => `これは${t}のかばんだ`,
];
common.forEach(({ name, list }, i) => {
  const top = Math.max(...list.map((r) => r.count));
  const readings = list.filter((r) => r.count >= top / 4).map((r) => r.reading);
  items.push(["surname", frame(surnameFrames, i)(`{${name}|${readings.join(",")}}`)]);
});

const nameFrames = [
  (t) => `${t}さんの記事を読んだ`,
  (t) => `今日は${t}が出演する`,
  (t) => `私は${t}のファンです`,
  (t) => `${t}選手が優勝した`,
  (t) => t,
];
const seen = new Set();
// 大谷翔平 is not in the query's answer; his name and reading are as Wikipedia gives them.
const people = [["大谷翔平", "おおたに しょうへい"], ...csv("people")];
let full = 0;
for (const [name, kana] of people) {
  const [family, given, more] = (kana ?? "").split(/[ 　]+/u);
  if (seen.has(name) || more || !given || !hiragana.test(family) || !hiragana.test(given)) continue;
  seen.add(name);
  // The cut: the surname that begins the name and is read as the kana's first part.
  const cut = [3, 2, 1, 4]
    .filter((n) => n < name.length)
    .find((n) => surnames.get(name.slice(0, n))?.some((r) => r.reading === family));
  if (!cut || full >= 350) continue;
  items.push(["full name", frame(nameFrames, full++)(`{${name.slice(0, cut)}|${family}}{${name.slice(cut)}|${given}}`)]);
}

const places = (kind, file, frames, limit) => {
  let n = 0;
  for (const [name, kana] of csv(file)) {
    if (seen.has(name) || !hiragana.test(kana ?? "") || !/^[一-鿿々ヶケノ]+[市町村区駅]$/u.test(name) || n >= limit) continue;
    seen.add(name);
    items.push([kind, frame(frames, n++)(`{${name}|${kana}}`)]);
  }
};
places("place", "cities", [(t) => `${t}に住んでいます`, (t) => `来週${t}へ行く`, (t) => `出身は${t}だ`], 200);
places("station", "stations", [(t) => `${t}で待ち合わせ`, (t) => `次は${t}です`, (t) => `${t}から歩いて五分`], 200);

items.push(...katakana(), ...casual());

const header = `# Everyday text with the right borders and readings. Made by make.mjs; see it for the sources.
# Wikidata and nanori's names: CC0 1.0. The rest was written for this file.
`;
const parts = { dev: [], unseen: [] };
const lines = new Set();
for (const [kind, text] of items) {
  if (lines.has(text)) continue;
  lines.add(text);
  // Split by what is scored, so that a word of the unseen part is in no line of the other.
  const scored = [...text.matchAll(/\{([^|]+)\|/g)].map((m) => m[1]).join("+");
  const byte = createHash("sha256").update(`${kind}\t${scored}`).digest()[0];
  parts[byte < 77 ? "unseen" : "dev"].push(`${kind}\t${text}`);
}
for (const [name, part] of Object.entries(parts)) {
  writeFileSync(new URL(`${name}.tsv`, import.meta.url), `${header}${part.join("\n")}\n`);
  console.log(name, part.length);
}
