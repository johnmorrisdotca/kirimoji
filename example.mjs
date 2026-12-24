import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { readModel, split } from "./dist/index.js";

const model = readModel(gunzipSync(readFileSync("models/m.bin.gz")));
for (const word of split(model, "東京に行った")) console.log(word.surface, word.reading, word.base);
