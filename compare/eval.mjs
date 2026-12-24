// Quality of every package on every corpus. usage: node eval.mjs [corpus ...]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { corpora } from "./gold.mjs";
import { joinDigits, scorer } from "./score.mjs";
import { systems } from "./systems.mjs";

// Unknown: a word that the whole dictionary our models are cut from does not have.
const lexicon = new Set();
for (const line of readFileSync(new URL("../data/unidic/lex.csv", import.meta.url), "utf8").split("\n")) {
  lexicon.add(line.slice(0, line.indexOf(",")).normalize("NFKC"));
}
const isUnknown = (word) => !lexicon.has(word.normalize("NFKC"));

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(corpora);
const only = process.env.SYSTEMS?.split(",");
const sentences = Object.fromEntries(names.map((n) => [n, corpora[n]()]));
const results = {};
for (const [system, load] of Object.entries(systems)) {
  if (only && !only.includes(system)) continue;
  let run;
  try {
    run = await load();
  } catch (error) {
    console.log(system, "did not load:", error.message.split("\n")[0]);
    continue;
  }
  for (const name of names) {
    const score = scorer(isUnknown);
    const joined = scorer(isUnknown);
    for (const sentence of sentences[name]) {
      const tokens = run(sentence.text);
      score.add(sentence, tokens);
      joined.add(sentence, joinDigits(sentence.text, tokens));
    }
    results[name] ??= {};
    results[name][system] = { ...score.result(), joined: joined.result() };
  }
  const percent = (value) => (100 * value).toFixed(2);
  const line = names.map((n) => `${n} ${percent(results[n][system].f1)} (${percent(results[n][system].joined.f1)})`);
  console.log(system, line.join("  "), "(digits joined)");
}
mkdirSync(new URL("results/", import.meta.url), { recursive: true });
writeFileSync(
  new URL(`results/quality-${names.join("+")}${process.env.OUT ?? ""}.json`, import.meta.url),
  JSON.stringify(results, null, 1),
);
