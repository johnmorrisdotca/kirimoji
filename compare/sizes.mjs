// What a page has to download for each package to work: its code and its dictionary, compressed with gzip -9
// (the lindera dictionaries as their release archives).
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { readModel, wordsAt } from "../dist/index.js";

const here = (path) => new URL(path, import.meta.url);
const size = (path) => statSync(here(path)).size;
const zipped = (path) => gzipSync(readFileSync(here(path)), { level: 9 }).length;
const all = (dir, end) =>
  readdirSync(here(dir))
    .filter((f) => f.endsWith(end))
    .map((f) => `${dir}/${f}`);
const sum = (list, measure) => list.reduce((a, f) => a + measure(f), 0);

const code = sum(all("../dist", ".js"), zipped);
const sizes = {
  "tiny-segmenter": zipped("node_modules/tiny-segmenter/lib/index.js"),
  budoux: zipped("node_modules/budoux/module/data/models/ja.js") + zipped("node_modules/budoux/module/parser.js"),
  kuromoji: sum(all("node_modules/kuromoji/dict", ".gz"), size) + zipped("node_modules/kuromoji/build/kuromoji.js"),
  "lindera (IPADIC)": size("../data/lindera-ipadic.zip") + zipped("node_modules/lindera-wasm/lindera_wasm_bg.wasm"),
  "lindera (UniDic)": size("../data/lindera-unidic.zip") + zipped("node_modules/lindera-wasm/lindera_wasm_bg.wasm"),
  "sudachi (mode C)": zipped("node_modules/sudachi/sudachi.js"),
  ...Object.fromEntries(["xs", "s", "m1", "m"].map((n) => [`kirimoji ${n}`, size(`../models/${n}.bin.gz`) + code])),
};
sizes["@sglkc/kuromoji"] = sizes.kuromoji;
console.table(sizes);
mkdirSync(here("results"), { recursive: true });
writeFileSync(here("results/sizes.json"), JSON.stringify(sizes, null, 1));

// What the guides say of the models themselves: how many words each has, and the costs in the example of 東京都.
const open = (n) => readModel(gunzipSync(readFileSync(here(`../models/${n}.bin.gz`))));
const cost = (surface) =>
  Math.min(...wordsAt(open("m"), surface, 0).filter((w) => w.surface === surface).map((w) => w.cost));
const models = {
  words: Object.fromEntries(["s", "m1", "m"].map((n) => [n, open(n).words])),
  costs: Object.fromEntries(["東京", "都", "東", "京都"].map((surface) => [surface, cost(surface)])),
};
writeFileSync(here("results/models.json"), JSON.stringify(models, null, 1));
