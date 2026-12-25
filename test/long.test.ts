import { describe, expect, it } from "vitest";
import { readNumbers } from "../src/numbers.js";
import type { Token as Word } from "../src/word.js";

const wordsOf = (surfaces: string[], times: number, pos: string): [string, Word[]] => {
  let at = 0;
  const words: Word[] = [];
  for (let i = 0; i < times; i++) {
    for (const surface of surfaces) {
      words.push({ surface, start: at, end: at + surface.length, reading: "", base: surface, pos, known: true });
      at += surface.length;
    }
  }
  return [surfaces.join("").repeat(times), words];
};

/** The best of three times to read the numbers of the pattern so many times over. */
const time = (surfaces: string[], times: number, pos: string): number => {
  let best = Number.POSITIVE_INFINITY;
  for (let turn = 0; turn < 3; turn++) {
    const [text, words] = wordsOf(surfaces, times, pos);
    const from = performance.now();
    readNumbers(text, words);
    best = Math.min(best, performance.now() - from);
  }
  return best;
};

describe("a long run of numbers is gone through once", () => {
  it.each([
    ["years in kanji", ["一", "九", "九", "五", "年"], ""],
    ["a list of years", ["一", "九", "九", "五", "、"], ""],
    ["two counts side by side", ["一、二"], ""],
    ["numbers and counters that are also names", ["三本"], "名詞-固有名詞"],
  ])("%s", (_, surfaces, pos) => {
    // Eight times the text takes about eight times as long; with the square of the length it would take sixty-four.
    const short = time(surfaces, 4_000, pos);
    expect(time(surfaces, 32_000, pos) / short).toBeLessThan(24);
  });
});
