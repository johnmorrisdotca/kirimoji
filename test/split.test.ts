import { describe, expect, it } from "vitest";
import { pack } from "../scripts/pack.mjs";
import { readModel, split } from "../src/index.js";
import { normalize } from "../src/normalize.js";
import { cheapest, type SlowWord } from "./slow.js";

let seed = 7;
const random = (below: number): number => {
  seed = (seed * 48271) % 2147483647;
  return seed % below;
};
// Symbols only, so that the guesses for unknown words are the one rule the slow version knows.
const alphabet = ["、", "。", "「", "」", "☆", "★"];
const piece = (length: number): string => Array.from({ length }, () => alphabet[random(alphabet.length)]).join("");

function dictionary() {
  const previousCount = 2 + random(4);
  const nextCount = 2 + random(4);
  const step = (): number => (random(200) - 100) * 64;
  const words = Array.from({ length: 3 + random(40) }, () => {
    const surface = piece(1 + random(4));
    return {
      surface,
      previous: 1 + random(previousCount - 1),
      next: 1 + random(nextCount - 1),
      cost: step(),
      pos: "記号",
      reading: "",
      base: surface,
    };
  });
  const costs = Int16Array.from({ length: previousCount * nextCount }, step);
  const unknown = { category: "SYMBOL", previous: 1, next: 1, cost: 8000 * 1, pos: "記号" };
  unknown.cost = 125 * 64;
  const model = readModel(pack({ words, unknown: [unknown], costs, previousCount, nextCount }));
  return { words: words as SlowWord[], costs, nextCount, unknown, model };
}

describe("split against the slow version", () => {
  it("finds a cut as cheap as any, on random dictionaries and texts", () => {
    for (let round = 0; round < 3000; round++) {
      const { words, costs, nextCount, unknown, model } = dictionary();
      const text = piece(random(14));
      const found = split(model, text);
      expect(found.map((word) => word.surface).join("")).toBe(text);
      if (!text) continue;
      const cuts = new Set(found.map((word) => `${word.start} ${word.end}`));
      expect(cheapest(text, words, costs, nextCount, unknown, cuts)).toBe(
        cheapest(text, words, costs, nextCount, unknown),
      );
    }
  });
});

describe("offsets into the original text", () => {
  const { model } = dictionary();
  it.each(["ｶﾞｷﾞﾊﾟABC123", "😀、👨‍👩‍👧。", "  ☆  ★ ", "Ａ１ｱ", ""])("slices back %j", (text) => {
    const words = split(model, text);
    let end = 0;
    for (const word of words) {
      expect(text.slice(word.start, word.end)).toBe(word.surface);
      expect(word.start).toBeGreaterThanOrEqual(end);
      expect(/[\udc00-\udfff]/.test(word.surface[0] as string)).toBe(false);
      end = word.end;
    }
    expect(words.map((word) => word.surface).join("")).toBe(text.replace(/[ \t\n\r　]/g, ""));
  });

  it("joins a half-width kana and its voicing mark into one character", () => {
    expect(normalize("ｶﾞﾊﾟa").text).toBe("ガパａ");
    expect([...normalize("ｶﾞﾊﾟa").at]).toEqual([0, 2, 4, 5]);
  });
});
