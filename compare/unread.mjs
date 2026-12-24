// The commonest words of free text that a model leaves unread, or reads otherwise than the model of every word does.
// usage: node unread.mjs [model] [how many]
import { createReadStream, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "../dist/index.js";

const root = new URL("..", import.meta.url).pathname;
const [name = "m", most = "300"] = process.argv.slice(2);
const load = (n) => loadModel(gunzipSync(readFileSync(`${root}models/${n}.bin.gz`)));
const model = load(name);
const full = load("all");
const japanese = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u;
const found = new Map();
const sources = [
  ["data/tatoeba.tsv", (line) => line.split("\t")[2], 1],
  ["data/wiki.txt", (line) => line, 8],
];
for (const [file, textOf, step] of sources) {
  let n = 0;
  for await (const line of createInterface({ input: createReadStream(root + file) })) {
    const text = textOf(line);
    if (!text || n++ % step) continue;
    const theirs = new Map(split(full, text).map((w) => [`${w.start} ${w.end}`, w]));
    for (const word of split(model, text)) {
      if (!japanese.test(word.surface)) continue;
      const other = theirs.get(`${word.start} ${word.end}`);
      if (word.reading && (!other?.reading || other.reading === word.reading)) continue;
      const key = `${word.surface} ${word.reading || "-"} ${other?.reading ?? "(split otherwise)"}`;
      const seen = found.get(key) ?? { n: 0, text };
      seen.n++;
      found.set(key, seen);
    }
  }
}
for (const [key, { n, text }] of [...found].sort((a, b) => b[1].n - a[1].n).slice(0, Number(most))) {
  console.log(n, key, text.slice(0, 30));
}
