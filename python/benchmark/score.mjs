// Scores what run.py wrote, with the scorer of compare/. usage: node python/benchmark/score.mjs <folder>
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { corpora } from "../../compare/gold.mjs";
import { joinDigits, scorer, spans } from "../../compare/score.mjs";
import { readingOf } from "../../scripts/reading.mjs";
import { bare, everyday, sound, whole } from "./sets.mjs";

const work = process.argv[2];
const lexicon = new Set();
for (const line of readFileSync(new URL("../../data/unidic/lex.csv", import.meta.url), "utf8").split("\n")) {
  lexicon.add(line.slice(0, line.indexOf(",")).normalize("NFKC"));
}
const isUnknown = (word) => !lexicon.has(word.normalize("NFKC"));
const gold = Object.fromEntries(["gsd-test", "pud", "knbc"].map((name) => [name, corpora[name]()]));
const sentences = whole();
const items = everyday();
// A number with its counter, or a place with its 市 or 駅, may rightly be two words: only the outer borders count.
const together = new Set(["counter", "date", "time", "money", "place", "station"]);
const kana = /^[ぁ-ゖァ-ヺー]+$/u;

const token = ([surface, reading, base, lemma, said]) => ({
  surface,
  reading: reading || (said ? readingOf(surface, lemma, said) : "").replaceAll("'", ""),
  base: base || surface,
  bare: !!base,
});

const results = {};
for (const file of readdirSync(work).filter((f) => f.startsWith("tokens-")).sort()) {
  const name = file.slice(7, -5);
  const tokens = JSON.parse(readFileSync(join(work, file), "utf8"));
  const out = {};
  for (const [corpus, list] of Object.entries(gold)) {
    const score = scorer(isUnknown);
    const joined = scorer(isUnknown);
    list.forEach((sentence, i) => {
      const words = tokens[corpus][i].map(token);
      score.add(sentence, words);
      joined.add(sentence, joinDigits(sentence.text, words));
    });
    out[corpus] = { ...score.result(), joined: joined.result().f1 };
  }
  const hasBase = tokens["gsd-test"].some((words) => words.some((w) => w[2]));
  const hasReading = tokens["gsd-test"].some((words) => words.some((w) => w[1] || w[4]));
  let all = 0;
  let without = 0;
  let plain = 0;
  sentences.forEach((sentence, i) => {
    const said = tokens.read?.[i] ?? tokens.whole[i].map(token).map((w) => w.reading || w.surface).join("");
    const right = bare(said) === sentence.gold;
    all += right;
    if (!sentence.figures) {
      plain++;
      without += right;
    }
  });
  const marked = { n: 0, cut: 0, read: 0 };
  items.forEach(({ kind, text, targets }, i) => {
    const found = spans(text, tokens.everyday[i].map(token));
    for (const target of targets) {
      const inside = found.filter((t) => t.start >= target.start && t.end <= target.end);
      const outer = inside[0]?.start === target.start && inside.at(-1)?.end === target.end;
      const cut = outer && (together.has(kind) || inside.length === 1);
      const said = inside.map((t) => t.reading || (kana.test(t.surface) ? t.surface : "?")).join("");
      marked.n++;
      marked.cut += cut;
      marked.read += cut && target.readings.includes(sound(said));
    }
  });
  out.hasBase = hasBase;
  out.hasReading = hasReading;
  out.whole = { all: all / sentences.length, without: without / plain, of: sentences.length };
  out.everyday = { cut: marked.cut / marked.n, read: marked.read / marked.n, of: marked.n };
  results[name] = out;
}
writeFileSync(join(work, "scores.json"), JSON.stringify(results, null, 1));
console.log(Object.keys(results).length, "scored");
