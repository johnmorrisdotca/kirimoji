// The sentences every package is given, the same ones compare/ uses. usage: node python/benchmark/texts.mjs <folder>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { corpora } from "../../compare/gold.mjs";
import { everyday, whole } from "./sets.mjs";

const work = process.argv[2];
mkdirSync(work, { recursive: true });
const texts = Object.fromEntries(["gsd-test", "pud", "knbc"].map((name) => [name, corpora[name]().map((s) => s.text)]));
texts.whole = whole().map((s) => s.text);
texts.everyday = everyday().map((s) => s.text);
// Long text in pieces of about 10,000 characters: one of the packages takes no longer text in one call.
texts.long = [""];
for (const text of [...texts["gsd-test"], ...texts.pud]) {
  if (texts.long.at(-1).length + text.length > 10000) texts.long.push("");
  texts.long[texts.long.length - 1] += text;
}
texts.short = texts.knbc.filter((t) => t.length <= 40).slice(0, 2000);
writeFileSync(join(work, "texts.json"), JSON.stringify(texts));
