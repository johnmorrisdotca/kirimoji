import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "./dist/index.js";

const model = loadModel(gunzipSync(readFileSync("models/m.bin.gz")));
for (const word of split(model, "東京に行った")) console.log(word.surface, word.reading, word.base);
