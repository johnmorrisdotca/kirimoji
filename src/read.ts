import { hiragana, isKana, katakana } from "./kana.js";
import { toLatin } from "./latin.js";
import { isCounter, isNumber } from "./numbers.js";
import type { Word } from "./split.js";

export type Script = "hiragana" | "katakana" | "latin";

/** A stretch of the reading and where it came from: `input.slice(start, end)` is what `text` reads. */
export interface Piece {
  start: number;
  end: number;
  text: string;
  /** What stands before it: the white space of the input, or in Latin letters the space between words. */
  space: string;
}

/** The reading of a whole text as pieces that keep their place in it. */
export function readings(input: string, words: readonly Word[], script: Script): Piece[] {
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
 */
export function read(input: string, words: readonly Word[], script: Script): string {
  const pieces = readings(input, words, script);
  const end = pieces[pieces.length - 1]?.end ?? 0;
  return pieces.map((piece) => piece.space + piece.text).join("") + input.slice(end);
}

// What is read: kanji, kana and figures. Latin letters and marks stay as written.
const spoken = /[\p{N}\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}々ー]/u;
const ascii = /^[!-~]+$/;

/** A word in kana where it is known how it is read, and as it is written where it is not. */
function kanaOf(word: Word): string {
  if (!spoken.test(word.surface)) return word.surface;
  if (isKana(word.surface)) return word.surface.normalize("NFKC");
  return word.reading || word.surface;
}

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
  if (isNumber(before.surface) && (isNumber(surface) || (isCounter(surface) && surface !== "円"))) return "";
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
  return groups.map((group) => {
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
      kana += said;
      // A verb's own final う is said apart: 思う omou, 食う kuu.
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
    const space = gap.includes("\n") ? gap : open || closes ? "" : " ";
    at = end;
    open = opens;
    return { start, end, text, space };
  });
}
