// The everyday-text test, by kind: how often each marked word is cut out right, and cut out and read right.
// usage: node everyday/score.mjs dev|unseen [system ...]     (MISSES=<kind> lists what kirimoji m gets wrong)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { longVowels, toKatakana } from "../../scripts/reading.mjs";
import { spans } from "../score.mjs";
import { kirimoji, systems } from "../systems.mjs";

const part = process.argv[2];
const names = process.argv.slice(3).length ? process.argv.slice(3) : ["kuromoji", "lindera (IPADIC)", "kirimoji m"];
// A number with its counter, or a place with its 市 or 駅, may rightly be two words: only the outer borders count.
const together = new Set(["counter", "date", "time", "money", "place", "station"]);
const sound = (s) => longVowels(toKatakana(s));
const kana = /^[ぁ-ゖァ-ヺー]+$/u;

const items = readFileSync(new URL(`${part}.tsv`, import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => {
    const [kind, marked] = line.split("\t");
    const targets = [];
    let text = "";
    for (const piece of marked.split(/(\{[^}]+\})/u)) {
      if (!piece.startsWith("{")) {
        text += piece;
        continue;
      }
      const [surface, readings] = piece.slice(1, -1).split("|");
      targets.push({ start: text.length, end: text.length + surface.length, readings: readings.split(",").map(sound) });
      text += surface;
    }
    return { kind, text: text.replace(/\s/gu, ""), targets };
  });

const results = {};
for (const name of names) {
  const run = await (systems[name] ? systems[name]() : kirimoji(name));
  const sum = {};
  for (const { kind, text, targets } of items) {
    const tokens = spans(text, run(text));
    for (const target of targets) {
      const inside = tokens.filter((t) => t.start >= target.start && t.end <= target.end);
      const outer = inside[0]?.start === target.start && inside.at(-1)?.end === target.end;
      const cut = outer && (together.has(kind) || inside.length === 1);
      const said = inside.map((t) => t.reading || (kana.test(t.surface) ? t.surface : "?")).join("");
      const read = cut && target.readings.includes(sound(said));
      for (const key of [kind, "all"]) {
        sum[key] ??= { n: 0, cut: 0, read: 0 };
        sum[key].n++;
        sum[key].cut += cut;
        sum[key].read += read;
      }
      if (name === (process.env.MODEL ?? "kirimoji m") && process.env.MISSES === kind && !read) {
        console.log(`${text.slice(target.start, target.end)}: ${tokens.map((t) => `${t.surface}/${t.reading}`).join(" ")}`);
      }
    }
  }
  results[name] = sum;
}
const table = {};
for (const kind of Object.keys(results[names[0]])) {
  table[kind] = { n: results[names[0]][kind].n };
  for (const name of names) {
    const r = results[name][kind];
    table[kind][`${name} cut`] = Number(((100 * r.cut) / r.n).toFixed(1));
    table[kind][`${name} read`] = Number(((100 * r.read) / r.n).toFixed(1));
  }
}
console.table(table);
mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`../results/everyday-${part}.json`, import.meta.url), JSON.stringify(results, null, 1));
