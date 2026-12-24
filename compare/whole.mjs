// Whole sentences read in hiragana, right only when every kana is: beside kuroshiro, on sentences whose readings
// people wrote. Tatoeba's Japanese transcriptions (https://tatoeba.org, CC BY 2.0 FR), those checked by a named
// member; to test only, none is in the package or the repository. Even-numbered sentences were used while working,
// odd ones are left unseen. Every `step`th sentence is taken.
// The file: https://downloads.tatoeba.org/exports/per_language/jpn/jpn_transcriptions.tsv.bz2, in data/tatoeba-read/.
// usage: node whole.mjs working|unseen [model ...]     (MISSES=<n> lists n that the first model gets wrong)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { read } from "../dist/index.js";
import { kirimoji, systems as packages } from "./systems.mjs";

const require = createRequire(import.meta.url);
const [part = "working", ...models] = process.argv.slice(2);
const step = Number(process.env.STEP ?? 8);

const hiragana = (text) => text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
// Marks and spaces are left out: the two write them differently.
const bare = (text) => hiragana(text.normalize("NFKC")).replace(/[\s\p{P}\p{S}]/gu, "");

const sentences = readFileSync(new URL("../data/tatoeba-read/jpn_transcriptions.tsv", import.meta.url), "utf8")
  .split("\n")
  .map((line) => line.split("\t"))
  .filter(([id, , script, who]) => script === "Hrkt" && who && Number(id) % 2 === (part === "working" ? 0 : 1))
  .filter((_, i) => i % step === 0)
  .map(([, , , , marked]) => ({
    text: marked.replace(/\[([^|\]]+)\|[^\]]*\]/g, "$1"),
    gold: bare(marked.replace(/\[[^|\]]+\|([^\]]*)\]/g, (_, readings) => readings.replaceAll("|", ""))),
    figures: /[0-9０-９]/.test(marked),
  }))
  // A reading that still has kanji was not finished.
  .filter(({ gold }) => !/\p{sc=Han}/u.test(gold));

const systems = {};
if (process.env.ALONE !== "1" && !process.env.OTHERS) {
  const Kuroshiro = require("kuroshiro").default ?? require("kuroshiro");
  const kuroshiro = new Kuroshiro();
  await kuroshiro.init(new (require("kuroshiro-analyzer-kuromoji"))());
  systems.kuroshiro = (text) => kuroshiro.convert(text, { to: "hiragana" });
}
// OTHERS=a,b reads with those packages instead, each word's reading after the last, and a word without one as written.
const others = process.env.OTHERS?.split(",") ?? [];
for (const name of others) {
  const run = await packages[name]();
  systems[name] = async (text) => run(text).map((word) => word.reading || word.surface).join("");
}
for (const name of others.length ? [] : models.length ? models : ["m"]) {
  const split = await kirimoji(name);
  systems[`kirimoji ${name}`] = async (text) => read(text, split(text), { script: "hiragana" });
}

const listed = [];
const counts = {};
const plain = sentences.filter((s) => !s.figures).length;
for (const [name, say] of Object.entries(systems)) {
  let all = 0;
  let without = 0;
  for (const { text, gold, figures } of sentences) {
    const got = bare(await say(text));
    if (got === gold) {
      all++;
      if (!figures) without++;
    } else if (name.startsWith("kirimoji") && listed.length < Number(process.env.MISSES ?? 0)) {
      listed.push(`${text}  ours ${got}  theirs ${gold}`);
    }
  }
  const percent = (n, of) => `${n} of ${of} (${((100 * n) / of).toFixed(1)}%)`;
  counts[name] = { all, of: sentences.length, without, plain };
  console.log(`${part}\t${name}\tall ${percent(all, sentences.length)}\twithout figures ${percent(without, plain)}`);
}
for (const line of listed) console.log(line);
mkdirSync(new URL("results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`results/whole-${part}${others.length ? "-others" : ""}.json`, import.meta.url), JSON.stringify(counts, null, 1));
