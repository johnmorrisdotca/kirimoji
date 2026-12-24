/**
 * One word of a text. `text.slice(start, end)` is `surface`.
 *
 * @example
 * ```ts
 * import { openModel, split } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * const [word] = split(model, "行った");
 * console.log(word.surface, word.reading, word.base); // 行っ イッ 行く
 * ```
 */
export interface Word {
  surface: string;
  /** Offsets into the text given, in UTF-16 units, as `String.prototype.slice` counts. */
  start: number;
  end: number;
  /** How the word is read, in katakana as kana spells it (ツヅク); empty when it cannot be told. */
  reading: string;
  /** The dictionary form: 行っ gives 行く. The surface when the word is not in the dictionary. */
  base: string;
  /** The part of speech, as UniDic names it: 名詞-普通名詞. */
  pos: string;
  /** False when the word is a guess from the kind of its characters. */
  known: boolean;
}

/** A word with what the rules that follow need of it, and no caller does. */
export interface Token extends Word {
  /** Offsets in the reading where two vowels are said apart and are no long vowel: ミズウミ (湖) has 2, before ウ. */
  apart?: number[];
  /** True for a counter whose number stands before it. */
  counted?: boolean;
}
