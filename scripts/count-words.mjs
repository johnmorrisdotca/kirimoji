// How often each word is seen in free text, split with the model of every word. Only the counts decide anything:
// which words a small model keeps. The two texts are counted apart, so that each can be given its own weight.
//   tatoeba: Tatoeba's Japanese sentences (CC BY 2.0 FR)
//   wiki: a piece of the Japanese Wikipedia (CC BY-SA 4.0), made plain by scripts/wiki-text.mjs
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "../dist/index.js";

const model = loadModel(gunzipSync(readFileSync("models/all.bin.gz")));
const sources = {
  tatoeba: ["data/tatoeba.tsv", (line) => line.split("\t")[2]],
  wiki: ["data/wiki.txt", (line) => line],
};
for (const [name, [file, textOf]] of Object.entries(sources)) {
  const forms = new Map();
  const bases = new Map();
  const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  let total = 0;
  for await (const line of createInterface({ input: createReadStream(file) })) {
    const text = textOf(line);
    if (!text) continue;
    for (const word of split(model, text)) {
      total++;
      if (!word.known) continue;
      add(forms, `${word.surface.normalize("NFKC")}\t${word.pos}`);
      add(bases, `${word.base.normalize("NFKC")}\t${word.pos}`);
    }
  }
  writeFileSync(`data/counts-${name}.json`, JSON.stringify({ total, forms: [...forms], bases: [...bases] }));
  console.log(`${name}: ${total} words, ${forms.size} forms, ${bases.size} dictionary forms`);
}
