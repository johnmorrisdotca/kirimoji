import { dictionaryOf, type Model } from "./model.js";
import { normalize } from "./normalize.js";

/**
 * A word of the dictionary as one place in a text could start it.
 *
 * @example
 * ```ts
 * import { openModel, wordsAt } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(wordsAt(model, "東京都", 1)[0].surface.startsWith("京")); // true
 * ```
 */
export interface Candidate {
  surface: string;
  /** In katakana; empty when the dictionary has none. */
  reading: string;
  /** The word's own cost: the lower, the likelier. The cost of following its neighbour is added to it. */
  cost: number;
}

/**
 * The dictionary words that start at one place in a text, cheapest first: what `split` chooses among.
 *
 * @param model - The dictionary.
 * @param text - The text.
 * @param start - The offset the words start at.
 * @returns One for each way of writing and reading.
 * @example
 * ```ts
 * import { openModel, wordsAt } from "@johnmorrisdotca/kirimoji";
 * import data from "@johnmorrisdotca/kirimoji/models/m";
 *
 * const model = await openModel(data);
 * console.log(wordsAt(model, "本を読む", 0).some((word) => word.reading === "ホン")); // true
 * ```
 */
export function wordsAt(model: Model, text: string, start: number): Candidate[] {
  const dictionary = dictionaryOf(model);
  const { trie } = dictionary;
  const written = normalize(text);
  const found = new Map<string, Candidate>();
  const first = written.at.indexOf(start);
  let node = first < 0 || first >= written.text.length ? 0 : (trie.start[written.text.charCodeAt(first)] as number);
  for (let end = first + 1; node !== 0; end++) {
    const surface = text.slice(start, written.at[end]);
    const spelled = written.text.slice(first, end);
    const row = trie.firstWord[node] as number;
    for (let word = row; word < row + (trie.wordCount[node] as number); word++) {
      const reading = dictionary.reading(word, spelled).replaceAll("'", "");
      const cost = dictionary.cost[word] as number;
      const key = `${surface} ${reading}`;
      if (cost < (found.get(key)?.cost ?? Number.POSITIVE_INFINITY)) found.set(key, { surface, reading, cost });
    }
    if (end >= written.text.length) break;
    const child = trie.firstChild[node] as number;
    let next = 0;
    for (let at = child; at < child + (trie.childCount[node] as number); at++) {
      if (trie.code[at] === written.text.charCodeAt(end)) next = at;
    }
    node = next;
  }
  return [...found.values()].sort((one, other) => one.cost - other.cost);
}
