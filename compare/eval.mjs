// Quality of every package on every corpus. usage: node eval.mjs [corpus ...]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { corpora } from "./gold.mjs";
import { scorer } from "./score.mjs";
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
    for (const sentence of sentences[name]) score.add(sentence, run(sentence.text));
    results[name] ??= {};
    results[name][system] = score.result();
  }
  console.log(system, names.map((n) => `${n} ${(100 * results[n][system].f1).toFixed(2)}`).join("  "));
}
mkdirSync(new URL("results/", import.meta.url), { recursive: true });
writeFileSync(
  new URL(`results/quality-${names.join("+")}${process.env.OUT ?? ""}.json`, import.meta.url),
  JSON.stringify(results, null, 1),
);
