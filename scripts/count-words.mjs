// How often each word is seen in free text, split with the model of every word. Only the counts decide anything:
// which words a small model keeps. The two texts are counted apart, so that each can be given its own weight.
//   tatoeba: Tatoeba's Japanese sentences (CC BY 2.0 FR)
//   aozora: modern works of Aozora Bunko in the public domain, by scripts/aozora-text.mjs
//   wiki: a piece of the Japanese Wikipedia (CC BY-SA 4.0), by scripts/wiki-text.mjs; only to compare with
// usage: node scripts/count-words.mjs [source ...]
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { gunzipSync, gzipSync } from "node:zlib";
import { readModel, split } from "../dist/index.js";

const model = readModel(gunzipSync(readFileSync("models/all.bin.gz")));
const plain = (line) => line;
const sources = {
  tatoeba: ["data/tatoeba.tsv", (line) => line.split("\t")[2]],
  aozora: ["data/aozora.txt", plain],
  wiki: ["data/wiki.txt", plain],
};
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ["tatoeba", "wiki"];
for (const name of wanted) {
  const [file, textOf] = sources[name];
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
  const counts = JSON.stringify({ total, forms: [...forms], bases: [...bases] });
  writeFileSync(`counts/${name}.json.gz`, gzipSync(counts, { level: 9 }));
  console.log(`${name}: ${total} words, ${forms.size} forms, ${bases.size} dictionary forms`);
}
