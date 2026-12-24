// Every package, used as its documentation shows. load() returns a function from text to words with a surface,
// and a reading and base form where the package gives them.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { gunzipSync } from "node:zlib";
import { readingOf } from "../scripts/reading.mjs";

const require = createRequire(import.meta.url);
const here = (path) => new URL(path, import.meta.url);

async function viterbite(name) {
  const { loadModel, split } = await import("../dist/index.js");
  const model = loadModel(gunzipSync(readFileSync(here(`../models/${name}.bin.gz`))));
  return (text) => split(model, text);
}

async function kuromoji(name) {
  const lib = require(name);
  const dicPath = require.resolve("kuromoji/package.json").replace("package.json", "dict");
  const tokenizer = await new Promise((resolve, reject) =>
    lib.builder({ dicPath }).build((error, built) => (error ? reject(error) : resolve(built))),
  );
  return (text) =>
    tokenizer.tokenize(text).map((t) => ({
      surface: t.surface_form,
      reading: t.reading && t.reading !== "*" ? t.reading : "",
      base: t.basic_form && t.basic_form !== "*" ? t.basic_form : t.surface_form,
    }));
}

async function lindera(dictionary) {
  const { loadDictionary, Tokenizer, Mode } = await import("lindera");
  const tokenizer = new Tokenizer(loadDictionary(here(`../data/lindera-${dictionary}`).pathname), Mode.normal());
  const has = (v) => v && v !== "*";
  const unidic = dictionary === "unidic";
  return (text) =>
    tokenizer.tokenize(text).map(({ surface, details: d }) => {
      // UniDic: 6 the reading of the lemma, 9 how it is said, 10 the dictionary form. IPADIC: 6 base, 7 reading.
      const base = unidic ? d[10] : d[6];
      const reading = unidic ? (has(d[9]) ? readingOf(surface, d[6], d[9]) : "") : has(d[7]) ? d[7] : "";
      return { surface, reading, base: has(base) ? base : surface };
    });
}

const surfaces = (list) => list.map((surface) => ({ surface }));

export const systems = {
  "Intl.Segmenter": async () => {
    const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
    return (text) => surfaces(Array.from(segmenter.segment(text), (s) => s.segment));
  },
  "tiny-segmenter": async () => {
    const Segmenter = require("tiny-segmenter");
    const segmenter = new Segmenter();
    return (text) => surfaces(segmenter.segment(text));
  },
  budoux: async () => {
    const { loadDefaultJapaneseParser } = await import("budoux");
    const parser = loadDefaultJapaneseParser();
    return (text) => surfaces(parser.parse(text));
  },
  kuromoji: () => kuromoji("kuromoji"),
  "@sglkc/kuromoji": () => kuromoji("@sglkc/kuromoji"),
  "lindera (IPADIC)": () => lindera("ipadic"),
  "lindera (UniDic)": () => lindera("unidic"),
  "viterbite xs": () => viterbite("xs"),
  "viterbite s": () => viterbite("s"),
  "viterbite m": () => viterbite("m"),
  "viterbite l": () => viterbite("l"),
};
