import type { Model } from "./model.js";
import { KirimojiError } from "./error.js";
import { split, type SplitOptions } from "./split.js";
import type { Word } from "./word.js";

/**
 * The text and its words, from either way of calling: a model and a text, which is split here, or a text and the words
 * already split from it, which must be its own.
 */
export function textAndWords(
  first: Model | string,
  second: string | readonly Word[],
  options?: SplitOptions,
): [string, readonly Word[]] {
  if (typeof first !== "string") {
    if (typeof second !== "string") throw new KirimojiError("bad-argument", "a model is followed by the text to split");
    return [second, split(first, second, options)];
  }
  if (!Array.isArray(second)) {
    throw new KirimojiError("bad-argument", "the model is missing: give a model and a text, or a text and its words");
  }
  let end = 0;
  for (const word of second as readonly Word[]) {
    if (typeof word?.start !== "number" || typeof word.end !== "number" || typeof word.surface !== "string") {
      throw new KirimojiError("bad-argument", "each word is one that split gave, with its surface, start and end");
    }
    if (word.start < end) throw new KirimojiError("bad-argument", `the words are not in order: "${word.surface}" at ${word.start}`);
    end = word.end;
    if (first.slice(word.start, word.end) !== word.surface) {
      throw new KirimojiError("bad-argument", `these words are not of this text: "${word.surface}" is not at ${word.start}`);
    }
  }
  return [first, second as readonly Word[]];
}
