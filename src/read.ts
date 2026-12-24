import { hiragana, isKana, katakana } from "./kana.js";
import { toLatin } from "./latin.js";
import { isCounter, isNumber } from "./numbers.js";
import type { Model } from "./model.js";
import { KirimojiError } from "./error.js";
import type { SplitOptions } from "./split.js";
import type { Token as Word } from "./word.js";
import { textAndWords } from "./text.js";

/**
 * How a reading is written: hiragana, katakana or Latin letters (Hepburn).
 *
 * @example
 * ```ts
 * import { openModel, read } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(read(model, "本", { script: "latin" })); // hon
 * ```
 */
export type Script = "hiragana" | "katakana" | "latin";

/**
 * How a reading is made.
 *
 * @example
 * ```ts
 * import { openModel, read } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(read(model, "図書館", { script: "latin", units: "long" })); // toshokan
 * ```
 */
export interface ReadOptions extends SplitOptions {
  /** `"hiragana"` (the default), `"katakana"` or `"latin"`. */
  script?: Script;
}

/**
 * A stretch of the reading and where it came from: `input.slice(start, end)` is what `text` reads.
 *
 * @example
 * ```ts
 * import { openModel, readings } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(readings(model, "本を")[0]); // { start: 0, end: 1, text: "ほん", space: "" }
 * ```
 */
export interface Piece {
  start: number;
  end: number;
  text: string;
  /** What stands before it: the white space of the input, or in Latin letters the space between words. */
  space: string;
}

/**
 * The reading of a whole text as pieces that keep their place in it.
 *
 * A text and the words `split` gave for it may be passed in place of the model and the text.
 *
 * @param model - The dictionary.
 * @param text - The text to read.
 * @param options - `script` chooses the letters; `units` how `split` cuts the text.
 * @returns One piece for each word, or for each run of joined words in Latin letters.
 * @example
 * ```ts
 * import { openModel, readings } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(readings(model, "東京へ", { script: "latin" }).map((piece) => piece.text)); // [ "tōkyō", "e" ]
 * ```
 */
export function readings(text: string, words: readonly Word[], options?: Pick<ReadOptions, "script">): Piece[];
export function readings(model: Model, text: string, options?: ReadOptions): Piece[];
export function readings(first: Model | string, second: string | readonly Word[], options?: ReadOptions): Piece[] {
  const script = scriptOf(options);
  const [input, words] = textAndWords(first, second, options);
  return piecesOf(input, words, script);
}

function scriptOf(options: ReadOptions = {}): Script {
  if (typeof options !== "object") throw new KirimojiError("bad-argument", 'options are an object, as { script: "latin" }');
  const { script = "hiragana" } = options;
  if (script !== "hiragana" && script !== "katakana" && script !== "latin") {
    throw new KirimojiError("bad-argument", `a script is "hiragana", "katakana" or "latin", not "${script}"`);
  }
  return script;
}

function piecesOf(input: string, words: readonly Word[], script: Script): Piece[] {
  if (script === "latin") return latin(input, words);
  const as = script === "hiragana" ? hiragana : katakana;
  let at = 0;
  return words.map((word) => {
    const space = input.slice(at, word.start);
    at = word.end;
    return { start: word.start, end: word.end, text: as(kanaOf(word)), space };
  });
}

/**
 * The reading of a whole text. In hiragana and katakana the white space of the input is kept; in Latin letters words
 * are spaced.
 *
 * In Latin letters (Hepburn): long vowels carry a macron (とうきょう tōkyō), but えい and いい stay ei and ii, and a
 * verb that ends in う keeps it (思う omou). The particles は, へ and を are wa, e and o. ん before a vowel or y is n'.
 * What belongs to a verb or adjective is joined to it (食べました tabemashita, 読んで yonde), as are the parts of a
 * number, its counter and a suffix; です, だ and the other particles stand apart.
 *
 * A text and the words `split` gave for it may be passed in place of the model and the text.
 *
 * @param model - The dictionary.
 * @param text - The text to read.
 * @param options - `script` chooses the letters; `units` how `split` cuts the text.
 * @returns The reading.
 * @example
 * ```ts
 * import { openModel, read } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(read(model, "東京へ行きました。")); // とうきょうへいきました。
 * ```
 */
export function read(text: string, words: readonly Word[], options?: Pick<ReadOptions, "script">): string;
export function read(model: Model, text: string, options?: ReadOptions): string;
export function read(first: Model | string, second: string | readonly Word[], options?: ReadOptions): string {
  const script = scriptOf(options);
  const [input, words] = textAndWords(first, second, options);
  const pieces = piecesOf(input, words, script);
  const end = pieces[pieces.length - 1]?.end ?? 0;
  return pieces.map((piece) => piece.space + piece.text).join("") + input.slice(end);
}

// What is read: kanji, kana and figures. Latin letters and marks stay as written.
const spoken = /[\p{N}\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}々ー]/u;
const ascii = /^[!-~]+$/;

/** A word in kana where it is known how it is read, and as it is written where it is not. */
function kanaOf(word: Word): string {
  // A sign that counts is said: 5% is ごパーセント.
  if (!spoken.test(word.surface)) return word.counted ? word.reading : word.surface;
  if (isKana(word.surface)) return word.surface.normalize("NFKC");
  return word.reading || word.surface;
}

// Nouns of one kanji that make one word with the noun before them, in the reading they have then: 郵便局 yūbinkyoku.
const endings: Record<string, string> = {
  局: "キョク",
  館: "カン",
  所: "ショ ジョ",
  場: "ジョウ",
  室: "シツ",
  員: "イン",
  者: "シャ",
  家: "カ",
  品: "ヒン",
  費: "ヒ",
  料: "リョウ",
  書: "ショ",
  券: "ケン",
  機: "キ",
  器: "キ",
  力: "リョク",
  性: "セイ",
  化: "カ",
  的: "テキ",
  語: "ゴ",
  人: "ジン ニン",
  院: "イン",
  園: "エン",
  校: "コウ",
  社: "シャ",
  部: "ブ",
  課: "カ",
  会: "カイ",
  車: "シャ",
  店: "テン",
  屋: "ヤ",
};
// Signs typed as one byte: no space is put beside one where the text had none.
const sign = /^[!-/:-@[-`{-~]+$/;

const honorifics = new Set(["さん", "君", "くん", "ちゃん", "様", "氏"]);
const inflecting = /^(動詞|形容詞|助動詞)/;
const standsApart = new Set(["です", "だ", "らしい", "べし"]);

/** Whether a word is written onto the one before it in Latin letters, and with what between them. */
function joint(before: Word, word: Word): string | undefined {
  if (before.end !== word.start) return undefined;
  // What was written together in Latin letters and marks stays together.
  if (!spoken.test(before.surface) && !spoken.test(word.surface)) {
    if (ascii.test(before.surface.normalize("NFKC")) && ascii.test(word.surface.normalize("NFKC"))) return "";
  }
  if (before.pos.startsWith("補助記号")) return undefined;
  const { pos, surface, base } = word;
  if (before.pos.startsWith("接頭辞")) return "";
  // 中 that means all through is one word with what stands before it: ichinichijū, sekaijū.
  if (surface === "中" && word.reading === "ジュウ") return "";
  if (isNumber(before.surface) && (isNumber(surface) || (isCounter(surface) && surface !== "円"))) return "";
  // The past and te forms that sound だ and で are part of their verb, as た and て are: 読んだ yonda.
  if (before.pos.startsWith("動詞") && /^[ンイ]$/.test(before.reading.slice(-1)) && /^(だ|だら|だり)$/.test(surface)) {
    return "";
  }
  if (before.pos.startsWith("名詞-") && before.pos !== "名詞-数詞" && Object.hasOwn(endings, surface) && endings[surface]?.split(" ").includes(word.reading)) {
    return "";
  }
  if (inflecting.test(before.pos)) {
    if (pos.startsWith("助動詞") && !standsApart.has(base)) return "";
    if (pos.startsWith("助詞") && /^(て|で|ば|ちゃ|じゃ|たり|だり)$/.test(surface) && !pos.endsWith("格助詞")) return "";
  }
  // A hyphen sets an honorific off from a name: tanaka-san, but okyakusan.
  if (honorifics.has(surface) && before.pos === "名詞-固有名詞") return "-";
  return pos.startsWith("接尾辞") ? "" : undefined;
}

const marks: Record<string, string> = { "。": ".", "、": ",", "・": " ", "「": '"', "」": '"', "『": '"', "』": '"' };
const opening = /^["([{“‘]$/;
const closing = /^[.,!?:;)\]}”’…%]+$/;

// Figures that count nothing stay as figures in Latin letters: iPhone 15, but 2台 is nidai.
const figures = /^[0-9０-９.,．，]+$/;

function latin(input: string, all: readonly Word[]): Piece[] {
  const words = all.map((word, i) =>
    figures.test(word.surface) && !isCounter(all[i + 1]?.surface ?? "") ? { ...word, reading: "" } : word,
  );
  const groups: { words: Word[]; joints: string[] }[] = [];
  for (const word of words) {
    const group = groups[groups.length - 1];
    const between = group && joint(group.words[group.words.length - 1] as Word, word);
    if (group && between !== undefined) {
      group.words.push(word);
      group.joints.push(between);
    } else groups.push({ words: [word], joints: [""] });
  }

  let at = 0;
  let quoted = false;
  let open = true;
  return groups.map((group, n) => {
    const start = (group.words[0] as Word).start;
    const end = (group.words[group.words.length - 1] as Word).end;
    let text = "";
    // The kana gathered since the last hyphen or word that is not kana, and where long vowels must not be made.
    let kana = "";
    let apart = new Set<number>();
    const flush = (): void => {
      text += toLatin(kana, apart);
      kana = "";
      apart = new Set();
    };
    group.words.forEach((word, i) => {
      const between = group.joints[i] as string;
      if (between) {
        flush();
        text += between;
      }
      apart.add(kana.length);
      if (word.pos.startsWith("助詞") && (word.surface === "は" || word.surface === "へ")) {
        flush();
        text += word.surface === "は" ? "wa" : "e";
        return;
      }
      let said = hiragana(kanaOf(word));
      if (said === "こんにちは" || said === "こんばんは") said = `${said.slice(0, -1)}わ`;
      for (const offset of word.apart ?? []) apart.add(kana.length + offset);
      kana += said;
      // A verb's own final う is said apart, whether or not the vowels sound long: 食う kuu.
      if (word.pos.startsWith("動詞") && word.base === word.surface && said.endsWith("う")) apart.add(kana.length - 1);
    });
    flush();
    text = [...text].map((c) => marks[c] ?? c.normalize("NFKC")).join("");

    let opens = opening.test(text);
    let closes = closing.test(text);
    // A straight quotation mark opens and closes by turns.
    if (text === '"') {
      opens = !quoted;
      closes = quoted;
      quoted = !quoted;
    }
    const gap = input.slice(at, start);
    const beside = sign.test((group.words[0] as Word).surface) || sign.test(groups[n - 1]?.words.at(-1)?.surface ?? "");
    const space = /[\n\r\u2028\u2029]/.test(gap) ? gap : open || closes || (beside && !gap) ? "" : " ";
    at = end;
    open = opens;
    return { start, end, text, space };
  });
}
