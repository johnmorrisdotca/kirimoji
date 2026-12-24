// How many of kuromoji's words come out the same in each mode of split, on 1,000 news sentences (UD Japanese GSD test
// and PUD) and 1,000 everyday ones (Tatoeba). A word is the same when it starts and ends where kuromoji's does; marks
// and spaces are not counted.
//
//   node compare/units.mjs

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "../dist/index.js";
import { corpora } from "./gold.mjs";

const at = (path) => new URL(path, import.meta.url);
const require = createRequire(import.meta.url);
const kuromoji = require("kuromoji");
const tokenizer = await new Promise((resolve, reject) => {
  const dicPath = require.resolve("kuromoji/package.json").replace("package.json", "dict");
  kuromoji.builder({ dicPath }).build((error, built) => (error ? reject(error) : resolve(built)));
});
const model = loadModel(gunzipSync(readFileSync(at("../models/m.bin.gz"))));

const news = [...corpora["gsd-test"](), ...corpora.pud()].map((sentence) => sentence.text);
const everyday = readFileSync(at("../data/tatoeba.tsv"), "utf8")
  .split("\n")
  .map((line) => line.split("\t")[2])
  .filter(Boolean);
const sets = {
  news: news.filter((_, i) => i % 1.5 < 1).slice(0, 1000),
  everyday: everyday.filter((_, i) => i % 249 === 0).slice(0, 1000),
};
const word = /[\p{L}\p{N}]/u;

const results = {};
for (const [name, sentences] of Object.entries(sets)) {
  for (const units of ["short", "long"]) {
    let same = 0;
    let all = 0;
    for (const sentence of sentences) {
      const ours = new Set(split(model, sentence, { units }).map((one) => `${one.start} ${one.end}`));
      let end = 0;
      for (const token of tokenizer.tokenize(sentence)) {
        const start = sentence.indexOf(token.surface_form, end);
        end = start + token.surface_form.length;
        if (!word.test(token.surface_form)) continue;
        all++;
        if (ours.has(`${start} ${end}`)) same++;
      }
    }
    results[`${name} ${units}`] = { same, all };
    console.log(`${name} (${sentences.length}), ${units}: ${((100 * same) / all).toFixed(1)}% of ${all} words`);
  }
}
mkdirSync(at("results/"), { recursive: true });
writeFileSync(at("results/units.json"), JSON.stringify(results, null, 1));
