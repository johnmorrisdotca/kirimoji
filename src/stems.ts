import { katakana } from "./kana.js";
import type { Dictionary } from "./model.js";
import type { Token } from "./word.js";

// A small model has some forms of a verb and lacks others: 掃く and not 掃い. The kanji reads the same in them all, so
// the reading of one that is kept serves for the one that is missing, at no cost in the model's size.

const kanji = /^\p{sc=Han}$/u;
const kana = /^[ぁ-ゖ]+/u;
const inflects = /^(動詞|形容詞)/;

// The kana an ending may start with, by the row its verb or adjective is of.
const rows = [
  "かきくけこい",
  "がぎぐげごい",
  "さしすせそ",
  "たちつてとっ",
  "なにぬねのん",
  "ばびぶべぼん",
  "まみむめもん",
  "らりるれろっ",
  "わいうえおっ",
  "いくかけ",
];

const sameRow = (one: string, other: string): boolean => rows.some((row) => row.includes(one) && row.includes(other));

/** How the kanji is read in the verb or adjective of the model whose ending is nearest to what follows it. */
function stem(model: Dictionary, character: string, after: string): string {
  const { trie } = model;
  let reading = "";
  let best = 0;
  let cheapest = 0;
  const visit = (node: number, ending: string): void => {
    const first = trie.firstWord[node] as number;
    for (let word = first; word < first + (trie.wordCount[node] as number); word++) {
      if (!ending || !inflects.test(model.pos[model.kind[word] as number] as string)) continue;
      let shared = 0;
      while (shared < ending.length && ending[shared] === after[shared]) shared++;
      const score = 2 * shared + (sameRow(ending[0] as string, after[0] as string) ? 1 : 0);
      const cost = model.cost[word] as number;
      if (score === 0 || score < best || (score === best && cost >= cheapest)) continue;
      const said = model.reading(word, character + ending).replaceAll("'", "");
      const written = katakana(ending);
      if (!said.endsWith(written)) continue;
      reading = said.slice(0, -written.length);
      best = score;
      cheapest = cost;
    }
    const child = trie.firstChild[node] as number;
    for (let next = child; next < child + (trie.childCount[node] as number); next++) {
      const c = String.fromCharCode(trie.code[next] as number);
      if (kana.test(c)) visit(next, ending + c);
    }
  };
  const root = trie.start[character.charCodeAt(0)] as number;
  if (root) visit(root, "");
  return reading;
}

/** Reads a lone kanji that the model lacks where kana of its ending follow it. */
export function readStems(model: Dictionary, input: string, words: Token[]): Token[] {
  for (const word of words) {
    if (word.known || word.reading || !kanji.test(word.surface)) continue;
    const after = kana.exec(input.slice(word.end, word.end + 8))?.[0];
    if (after) word.reading = stem(model, word.surface, after);
  }
  return words;
}
