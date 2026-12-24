import { longVowels, toKatakana } from "../scripts/reading.mjs";

const kanji = /[一-鿿㐀-䶿々]/u;
const katakana = /^[ァ-ヺー]+$/u;
const wide = (s) => s.normalize("NFKC");
const sound = (s) => longVowels(toKatakana(s ?? ""));

// Words with a formal and an everyday reading, both right: for a second reading figure that takes either, from any
// package. The corpora write the formal one.
const pairs = [
  [/私/u, "ワタクシ", "ワタシ"],
  [/日本/u, "ニッポン", "ニホン"],
  [/明日/u, "アス", "アシタ"],
  [/明後日/u, "ミョウゴニチ", "アサッテ"],
  [/今日/u, "コンニチ", "キョウ"],
  [/^他$/u, "タ", "ホカ"],
];
const either = (surface, reading) => {
  let out = toKatakana(reading ?? "");
  for (const [word, formal, everyday] of pairs) if (word.test(surface)) out = out.replace(formal, everyday);
  return longVowels(out);
};

/**
 * Words as spans of the squeezed text. A system gives surfaces in order (start and end are used when it has them);
 * each surface is found again in the text, so a system that drops white space or marks still lines up.
 */
export function spans(text, tokens) {
  const out = [];
  let at = 0;
  for (const token of tokens) {
    const surface = token.surface.replace(/\s+/gu, "");
    if (!surface) continue;
    const start = text.indexOf(surface, at);
    if (start < 0) continue;
    at = start + surface.length;
    out.push({ ...token, start, end: at });
  }
  return out;
}

const figures = /^[0-9０-９]+$/u;
const point = /^[,.，．]$/u;

/**
 * The same tokens with the digits of one number in one word, for every package alike: some dictionaries give each
 * digit apart and the checked corpora do not.
 */
export function joinDigits(text, tokens) {
  const out = [];
  for (const token of spans(text, tokens)) {
    const last = out.at(-1);
    if (last && last.end === token.start && figures.test(token.surface)) {
      const before = out.at(-2);
      if (point.test(last.surface) && before?.end === last.start && /[0-9０-９]$/u.test(before.surface)) {
        out.pop();
        before.surface += last.surface + token.surface;
        before.end = token.end;
        continue;
      }
      if (/[0-9０-９]$/u.test(last.surface) && /^[0-9０-９,.，．]+$/u.test(last.surface)) {
        last.surface += token.surface;
        last.end = token.end;
        continue;
      }
    }
    out.push({ ...token });
  }
  return out;
}

export function scorer(isUnknown) {
  const sum = {};
  const count = (name, hit) => {
    sum[name] ??= [0, 0];
    sum[name][0] += hit ? 1 : 0;
    sum[name][1]++;
  };
  return {
    add(sentence, tokens) {
      const found = spans(sentence.text, tokens);
      const mine = new Map(found.map((t) => [`${t.start} ${t.end}`, t]));
      const gold = new Set(sentence.words.map((w) => `${w.start} ${w.end}`));
      for (const t of found) count("precision", gold.has(`${t.start} ${t.end}`));
      const cuts = new Set(found.map((t) => t.end));
      const goldCuts = new Set(sentence.words.map((w) => w.end));
      for (const c of goldCuts) if (c < sentence.text.length) count("cutRecall", cuts.has(c));
      for (const c of cuts) if (c < sentence.text.length) count("cutPrecision", goldCuts.has(c));
      let previous;
      for (const word of sentence.words) {
        const same = mine.get(`${word.start} ${word.end}`);
        count("recall", !!same);
        if (word.upos === "PROPN" || /固有名詞|人名|地名|組織名/u.test(word.xpos ?? "")) count("names", !!same);
        if (katakana.test(word.surface) && word.surface.length > 1) count("katakana", !!same);
        if (previous && /^[0-9０-９〇一二三四五六七八九十百千万億]+$/u.test(previous.surface))
          count("counters", !!same);
        if (isUnknown(word.surface)) count("unknown", !!same);
        if (kanji.test(word.surface) && word.reading) {
          count("reading", !!same && sound(same.reading) === sound(word.reading));
          count("either", !!same && either(word.surface, same.reading) === either(word.surface, word.reading));
          if (same) count("readingWhenCut", sound(same.reading) === sound(word.reading));
        }
        if (/^(動詞|形容詞|助動詞)/u.test(word.xpos ?? "") && word.base) {
          count("base", !!same && wide(same.base ?? "") === wide(word.base));
        }
        previous = word;
      }
    },
    result() {
      const rate = (name) => (sum[name] ? sum[name][0] / sum[name][1] : undefined);
      const f = (p, r) => (p + r ? (2 * p * r) / (p + r) : 0);
      const out = { f1: f(rate("precision"), rate("recall")), cutF1: f(rate("cutPrecision"), rate("cutRecall")) };
      for (const name of Object.keys(sum)) out[name] = rate(name);
      out.counts = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v[1]]));
      return out;
    },
  };
}
