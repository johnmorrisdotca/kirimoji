// How often each word is seen in free text: Tatoeba's Japanese sentences (CC BY 2.0 FR), split with the model of
// every word. Only the counts decide anything: which words a small model keeps.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "../dist/index.js";

const model = loadModel(gunzipSync(readFileSync("models/all.bin.gz")));
const forms = new Map();
const bases = new Map();
const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
for (const line of readFileSync("data/tatoeba.tsv", "utf8").split("\n")) {
  const text = line.split("\t")[2];
  if (!text) continue;
  for (const word of split(model, text)) {
    if (!word.known) continue;
    add(forms, `${word.surface.normalize("NFKC")}\t${word.pos}`);
    add(bases, `${word.base.normalize("NFKC")}\t${word.pos}`);
  }
}
writeFileSync("data/counts.json", JSON.stringify({ forms: [...forms], bases: [...bases] }));
console.log(`${forms.size} forms, ${bases.size} dictionary forms`);
