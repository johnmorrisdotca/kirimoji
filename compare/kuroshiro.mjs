// Readings, furigana and Latin letters beside kuroshiro (on kuromoji), on the same sentences.
// usage: node kuroshiro.mjs right | speed
// Right: furigana as each gives it, as HTML, read back the same way for both, over the words whose reading is marked
// (the everyday test) or checked (GSD test). Latin letters: one spelling rule a line, spaces left out.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { furigana, read, rubyHtml } from "../dist/index.js";
import { longVowels, toKatakana } from "../scripts/reading.mjs";
import { corpora } from "./gold.mjs";
import { kirimoji } from "./systems.mjs";

const require = createRequire(import.meta.url);
const Kuroshiro = require("kuroshiro").default ?? require("kuroshiro");
const Analyzer = require("kuroshiro-analyzer-kuromoji");

const kuroshiro = new Kuroshiro();
await kuroshiro.init(new Analyzer());
const split = await kirimoji("m");

const systems = {
  kuroshiro: {
    html: (text) => kuroshiro.convert(text, { to: "hiragana", mode: "furigana" }),
    hiragana: (text) => kuroshiro.convert(text, { to: "hiragana" }),
    latin: (text) => kuroshiro.convert(text, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" }),
  },
  "kirimoji m": {
    html: async (text) => rubyHtml(furigana(text, split(text))),
    hiragana: async (text) => read(text, split(text), { script: "hiragana" }),
    latin: async (text) => read(text, split(text), { script: "latin" }),
  },
};

const entities = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const plainText = (text) => text.replace(/&(amp|lt|gt|quot|#39);/g, (e) => entities[e]);

/** The stretches of a furigana page: where each stands in the text, and how it is read. */
function stretches(html) {
  const out = [];
  let at = 0;
  for (const [, base, rt, plain] of html.matchAll(/<ruby>([^<]*)<rp>\(<\/rp><rt>([^<]*)<\/rt><rp>\)<\/rp><\/ruby>|([^<]+|<)/gu)) {
    const text = plainText(base ?? plain);
    // Kana outside a ruby says itself, a character at a time.
    for (const piece of rt === undefined ? text : [text]) {
      out.push({ start: at, end: at + piece.length, said: rt === undefined ? piece : plainText(rt) });
      at += piece.length;
    }
  }
  return out;
}

const sound = (s) => longVowels(toKatakana(s));

const everyday = (part) =>
  readFileSync(new URL(`everyday/${part}.tsv`, import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      let text = "";
      const targets = [];
      for (const piece of line.split("\t")[1].split(/(\{[^}]+\})/u)) {
        if (!piece.startsWith("{")) {
          text += piece.replace(/\s/gu, "");
          continue;
        }
        const [surface, readings] = piece.slice(1, -1).split("|");
        targets.push({ start: text.length, end: text.length + surface.length, readings: readings.split(",") });
        text += surface;
      }
      return { text, targets };
    });
const gsd = () =>
  corpora["gsd-test"]().map(({ text, words }) => ({
    text,
    targets: words
      .filter((w) => w.reading && /\p{sc=Han}/u.test(w.surface))
      .map((w) => ({ start: w.start, end: w.end, readings: [w.reading] })),
  }));

async function right() {
  const sets = { "everyday, working part": everyday("dev"), "everyday, unseen part": everyday("unseen"), "GSD test": gsd() };
  for (const [set, sentences] of Object.entries(sets)) {
    for (const [name, system] of Object.entries(systems)) {
      let checked = 0;
      let good = 0;
      for (const { text, targets } of sentences) {
        const read_ = stretches(await system.html(text));
        for (const { start, end, readings } of targets) {
          // Words with kanji and no figures: neither sets furigana over kana or over 800.
          const surface = text.slice(start, end);
          if (!/\p{sc=Han}/u.test(surface) || /\p{N}/u.test(surface)) continue;
          checked++;
          const inside = read_.filter((s) => s.start < end && s.end > start);
          if (inside[0]?.start !== start || inside.at(-1)?.end !== end) continue;
          const said = sound(inside.map((s) => s.said).join(""));
          if (readings.some((r) => sound(r) === said)) good++;
        }
      }
      console.log(`${set}\t${name}\t${good} of ${checked}\t${((100 * good) / checked).toFixed(1)}%`);
    }
  }
  const rules = readFileSync(new URL("latin.tsv", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t"));
  // Macrons and doubled vowels are both accepted.
  const even = (s) =>
    s.toLowerCase().replace(/ō|ou|oo/g, "o").replace(/ū|uu/g, "u").replace(/ā|aa/g, "a").replace(/ī|ii/g, "i").replace(/[\s.,-]/g, "");
  for (const [name, system] of Object.entries(systems)) {
    let good = 0;
    const missed = [];
    for (const [text, expected] of rules) {
      const got = await system.latin(text);
      if (even(got) === even(expected)) good++;
      else missed.push(`${text} ${got}`);
    }
    console.log(`Latin letters\t${name}\t${good} of ${rules.length}\t${missed.join(" | ")}`);
  }
}

async function speed() {
  const long = corpora["gsd-test"]().map((s) => s.text).join("");
  const short = corpora.knbc().map((s) => s.text).filter((t) => t.length <= 40).slice(0, 1000);
  const shortLength = short.reduce((a, t) => a + t.length, 0);
  const best = {};
  for (let round = 0; round < 7; round++) {
    const names = Object.keys(systems);
    for (const name of round % 2 ? names.reverse() : names) {
      for (const [kind, convert] of Object.entries(systems[name])) {
        let start = performance.now();
        await convert(long);
        const a = long.length / (performance.now() - start);
        start = performance.now();
        for (const text of short) await convert(text);
        const b = shortLength / (performance.now() - start);
        best[`${name}, ${kind}`] ??= [0, 0];
        best[`${name}, ${kind}`] = [Math.max(best[`${name}, ${kind}`][0], a), Math.max(best[`${name}, ${kind}`][1], b)];
      }
    }
  }
  console.log(`long text of ${long.length} characters; ${short.length} short messages`);
  for (const [key, [a, b]] of Object.entries(best)) console.log(`${key}\t${Math.round(1000 * a)}\t${Math.round(1000 * b)}`);
  const speeds = Object.fromEntries(
    Object.entries(best).map(([key, [a, b]]) => [key, { long: Math.round(1000 * a), short: Math.round(1000 * b) }]),
  );
  mkdirSync(new URL("results/", import.meta.url), { recursive: true });
  writeFileSync(new URL("results/speed-furigana.json", import.meta.url), JSON.stringify(speeds, null, 1));
}

await (process.argv[2] === "speed" ? speed() : right());
