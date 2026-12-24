// Gathers what the measuring programs wrote in compare/results into compare/figures.json, the one file every table and
// graph is made from. results/ is not committed; figures.json is.
//
//   sh compare/quality.sh                      quality and sizes
//   node compare/whole.mjs unseen m            whole sentences (and working)
//   OTHERS="lindera (IPADIC),lindera (UniDic),sudachi (mode C)" node compare/whole.mjs unseen
//   node compare/everyday/score.mjs unseen     everyday text (and dev)
//   node compare/units.mjs                     short and long units
//   OUT=-laptop node compare/bench.mjs         speed of splitting
//   node compare/kuroshiro.mjs speed           speed of furigana and readings
//   node platform/memory.mjs                   memory, on Linux only (node:26-slim in Docker)
//   node compare/figures.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { corpora } from "./gold.mjs";

const read = (name) => JSON.parse(readFileSync(new URL(`results/${name}.json`, import.meta.url), "utf8"));

const quality = {};
for (const file of ["quality-gsd-test+pud+knbc", "quality-gsd-test+pud+knbc-sudachi"]) {
  for (const [corpus, systems] of Object.entries(read(file))) {
    for (const [name, one] of Object.entries(systems)) {
      const percent = (value) => Math.round(1000 * value) / 10;
      quality[name] ??= {};
      quality[name][corpus] = {
        words: percent(one.f1),
        joined: percent(one.joined.f1),
        reading: percent(one.reading),
        base: percent(one.base),
        names: percent(one.names),
        unknown: percent(one.unknown),
      };
    }
  }
}

const figures = {
  quality,
  sizes: read("sizes"),
  memory: Object.fromEntries(
    Object.entries(read("memory")).map(([name, { total, private: own, file }]) => [name, { total, private: own, file }]),
  ),
  speed: read("speed-laptop").systems,
  furiganaSpeed: read("speed-furigana"),
  whole: { unseen: { ...read("whole-unseen"), ...read("whole-unseen-others") }, working: read("whole-working") },
  everyday: {
    unseen: Object.fromEntries(Object.entries(read("everyday-unseen")).map(([name, kinds]) => [name, kinds.all])),
  },
  units: read("units"),
  models: read("models"),
  tests: Object.fromEntries(
    ["gsd-test", "pud", "knbc"].map((name) => {
      const sentences = corpora[name]();
      return [name, { sentences: sentences.length, words: sentences.reduce((sum, one) => sum + one.words.length, 0) }];
    }),
  ),
};
writeFileSync(new URL("figures.json", import.meta.url), `${JSON.stringify(figures, null, 1)}\n`);
