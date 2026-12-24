// What a page has to download for each package to work: its code and its dictionary, compressed with gzip -9
// (the lindera dictionaries as their release archives).
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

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
  ...Object.fromEntries(
    ["xs", "s", "m", "l", "all"].map((n) => [`viterbite ${n}`, size(`../models/${n}.bin.gz`) + code]),
  ),
};
sizes["@sglkc/kuromoji"] = sizes.kuromoji;
console.table(sizes);
mkdirSync(here("results"), { recursive: true });
writeFileSync(here("results/sizes.json"), JSON.stringify(sizes, null, 1));
