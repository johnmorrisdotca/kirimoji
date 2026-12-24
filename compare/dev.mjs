// The lines of both tables on GSD dev, the only corpus anything is chosen on. usage: node dev.mjs <model> ...
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "../dist/index.js";
import { corpora } from "./gold.mjs";
import { scorer } from "./score.mjs";

const sentences = corpora["gsd-dev"]();
for (const name of process.argv.slice(2)) {
  const file = new URL(`../models/${name}.bin.gz`, import.meta.url);
  const model = loadModel(gunzipSync(readFileSync(file)));
  const score = scorer(() => false);
  for (const sentence of sentences) score.add(sentence, split(model, sentence.text));
  const r = score.result();
  const line = ["f1", "reading", "either", "base", "names"].map((k) => `${k} ${(100 * r[k]).toFixed(2)}`).join("  ");
  console.log(`${name} ${statSync(file).size} bytes  ${line}`);
}
