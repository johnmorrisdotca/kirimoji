import { describe, expect, it } from "vitest";
import { readNumbers } from "../src/numbers.js";
import type { Word } from "../src/split.js";

const read = (...surfaces: string[]): string => {
  let at = 0;
  const words = surfaces.map((surface): Word => {
    const start = at;
    at += surface.length;
    return { surface, start, end: at, reading: "", base: surface, pos: "", known: true };
  });
  return readNumbers(surfaces.join(""), words)
    .map((word) => word.reading)
    .join("|");
};

describe("readNumbers", () => {
  it.each([
    [["一", "本"], "イッ|ポン"],
    [["三", "本"], "サン|ボン"],
    [["6", "本"], "ロッ|ポン"],
    [["六", "百"], "ロッ|ピャク"],
    [["八", "歳"], "ハッ|サイ"],
    [["二十", "日"], "ハツ|カ"],
    [["二十", "四", "日"], "ニジュウ|ヨッ|カ"],
    [["二", "日"], "フツ|カ"],
    [["4", "月", "1", "日"], "シ|ガツ|ツイタ|チ"],
    [["9", "時"], "ク|ジ"],
    [["1", "人"], "ヒト|リ"],
    [["10", "分"], "ジュッ|プン"],
    [["3", "階"], "サン|ガイ"],
    [["3800", "円"], "サンゼンハッピャク|エン"],
    [["2024", "年"], "ニセンニジュウヨ|ネン"],
    [["三", "万", "円"], "サン|マン|エン"],
  ])("reads %j", (surfaces, expected) => {
    expect(read(...surfaces)).toBe(expected);
  });

  it("makes one word of the digits of one number", () => {
    const words = readNumbers("1,500", [
      { surface: "1", start: 0, end: 1, reading: "", base: "1", pos: "", known: true },
      { surface: ",", start: 1, end: 2, reading: "", base: ",", pos: "", known: true },
      { surface: "5", start: 2, end: 3, reading: "", base: "5", pos: "", known: true },
      { surface: "0", start: 3, end: 4, reading: "", base: "0", pos: "", known: true },
      { surface: "0", start: 4, end: 5, reading: "", base: "0", pos: "", known: true },
    ]);
    expect(words.map((w) => [w.surface, w.reading])).toEqual([["1,500", "センゴヒャク"]]);
  });
});
