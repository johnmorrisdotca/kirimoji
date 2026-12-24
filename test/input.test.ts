import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { furigana, loadModel, openModel, posName, read, readings, rubyHtml, type Script, split } from "../src/index.js";

const file = readFileSync(new URL("../models/m.bin.gz", import.meta.url));
const bytes = gunzipSync(file);
const model = loadModel(bytes);
const surfaces = (text: string) => split(model, text).map((word) => word.surface);
const hiragana = (text: string) => read(model, text, "hiragana");

/** Every word is where it says, and the words and what lies between them are the text. */
const holds = (text: string) => {
  let end = 0;
  let joined = "";
  for (const word of split(model, text)) {
    expect(word.start).toBeGreaterThanOrEqual(end);
    expect(text.slice(word.start, word.end)).toBe(word.surface);
    joined += text.slice(end, word.start) + word.surface;
    end = word.end;
  }
  expect(joined + text.slice(end)).toBe(text);
  expect(furigana(model, text).map((part) => part.text).join("")).toBe(text);
};

describe("characters that are written in two", () => {
  it.each([
    ["か\u3099っこうへ行く", "がっこうへ行く"],
    ["東京タワーへ行った".normalize("NFD"), "東京タワーへ行った"],
  ])("reads a voicing mark that stands apart as one with its kana: %j", (apart, whole) => {
    expect(surfaces(apart).map((surface) => surface.normalize("NFC"))).toEqual(surfaces(whole));
    expect(hiragana(apart)).toBe(hiragana(whole));
    holds(apart);
  });

  it("keeps a variation selector with its kanji", () => {
    for (const text of ["葛\u{E0100}城市", "辻\u{E0101}さん", "邊\uFE00り"]) holds(text);
    expect(surfaces("葛\u{E0100}城市")).toEqual(["葛\u{E0100}城", "市"]);
    expect(rubyHtml(model, "辻\u{E0101}さん")).toContain("<ruby>辻\u{E0101}<rp>");
  });

  it("keeps a letter and its mark in one word", () => {
    expect(surfaces("Gu\u0308nterさん")).toEqual(["Gu\u0308nter", "さん"]);
  });

  it("sets no furigana on a half-width voicing mark", () => {
    const word = { surface: "泳ｸﾞ", start: 0, end: 3, reading: "オヨグ", base: "泳ぐ", pos: "動詞", known: true };
    expect(furigana("泳ｸﾞ", [word]).map((part) => [part.text, part.reading])).toEqual([
      ["泳", "およ"],
      ["ｸﾞ", undefined],
    ]);
  });

  it("holds for marks with nothing to stand on, and halves of a pair", () => {
    for (const text of ["\u3099あ", " \u3099", "本 \u{E0100}", "\ud800あ\udc00", "𠮷野家", "👨‍👩‍👧", ""]) holds(text);
  });

  it("reads half-width katakana the dictionary lacks", () => {
    const [word] = split(model, "ｸﾞﾙﾝﾎﾟﾔ");
    expect(word?.known === true || word?.reading !== "").toBe(true);
    for (const one of split(model, "ｸﾞﾙﾝﾎﾟﾔ")) expect(one.reading).not.toBe("");
  });
});

describe("white space of every kind", () => {
  it.each(["\u00a0", "\u2009", "\u2028", "\u202f", "\u000c", "\ufeff"])("is between words: %j", (space) => {
    expect(surfaces(`本${space}を`)).toEqual(["本", "を"]);
  });

  it.each(["\n", "\r", "\r\n", "\u2028"])("keeps the line break %j in Latin letters", (space) => {
    expect(read(model, `本${space}本`, "latin")).toBe(`hon${space}hon`);
  });
});

describe("names that every object has", () => {
  it.each(["東京constructor", "未constructor", "既toString", "東京valueOf", "お__proto__"])("reads %s", (text) => {
    for (const script of ["hiragana", "latin"] as const) expect(read(model, text, script)).not.toContain("function");
    for (const word of split(model, text)) expect(typeof word.reading).toBe("string");
  });

  it("are no part of speech", () => {
    expect(posName("constructor")).toBe("constructor");
    expect(posName("toString-x")).toBe("toString-x");
  });
});

describe("what is asked wrongly", () => {
  it("refuses a script, units or a text it does not know", () => {
    expect(() => read(model, "本", "romaji" as Script)).toThrow(/hiragana/);
    expect(() => readings(model, "本", "" as Script)).toThrow(TypeError);
    expect(() => split(model, "本", { units: "Long" as "long" })).toThrow(/units/);
    expect(() => split(model, 5 as unknown as string)).toThrow(TypeError);
  });

  it("refuses words out of order", () => {
    const words = split(model, "本を読む");
    expect(() => furigana("本を読む", [...words].reverse())).toThrow(/order/);
    expect(() => read("本を読む", words.slice(0, 1).concat(words.slice(0, 1)), "hiragana")).toThrow(/order/);
  });

  it("aligns a reading that does not fit in good time", () => {
    const surface = `${"漢あ".repeat(10)}い`;
    const word = { surface, start: 0, end: surface.length, reading: "あ".repeat(30), base: surface, pos: "", known: true };
    expect(furigana(surface, [word]).map((part) => part.text).join("")).toBe(surface);
  }, 2000);
});

describe("a circle typed for nought", () => {
  it("stays as written", () => {
    holds("二○年");
    holds("一○万円");
  });
});

describe("a clue counts only near its word", () => {
  const between = "今日はいい天気だと思います。".repeat(10);
  it.each([
    ["予算の額を決めた。", "汗をかいた。"],
    ["金は大切だ。", "鉄と銀と銅。"],
    ["辛い別れだった。", "料理を食べた。"],
  ])("%s", (sentence, other) => {
    const alone = hiragana(sentence);
    expect(hiragana(`${sentence}${between}${other}`).startsWith(alone)).toBe(true);
    expect(hiragana(`${other}${between}${sentence}`).endsWith(alone)).toBe(true);
  });
});

// Each text took seconds when the time grew with the square of the length; all of them now take well under one.
describe("time against length", () => {
  it.each(["額", "金は", "辛", "通っ", "一", "的", "弾", "〇", "1", "1,"])(
    "%s again and again",
    (unit) => {
      const text = unit.repeat(120_000 / unit.length);
      const from = performance.now();
      read(model, text, "latin");
      expect(performance.now() - from).toBeLessThan(2500);
    },
  );
});

describe("a model file that is not whole", () => {
  const header = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const changed = (from: string, to: string) => {
    const out = new Uint8Array(bytes);
    const at = bytes.indexOf(from);
    out.set(new TextEncoder().encode(to), at);
    return out;
  };

  it.each([0, 3, 10, 4 + header, bytes.length >> 1, bytes.length - 5])("is refused when cut at %i", (length) => {
    expect(() => loadModel(bytes.subarray(0, length))).toThrow(/not a model file|cut short/);
  });

  it("is refused with bytes after its end", () => {
    const longer = new Uint8Array(bytes.length + 1);
    longer.set(bytes);
    expect(() => loadModel(longer)).toThrow(/not a model file|cut short/);
  });

  it("is refused when newer, saying so", () => {
    expect(() => loadModel(changed('"format":1', '"format":2'))).toThrow(/newer/);
  });

  it("is refused when it is something else", () => {
    expect(() => loadModel(new TextEncoder().encode("<!DOCTYPE html><title>404</title>"))).toThrow(/not a model file/);
  });

  it("says what is wrong when opening it", async () => {
    await expect(openModel(file.subarray(0, 1000))).rejects.toThrow(/cut short/);
    await expect(openModel(undefined as unknown as string)).rejects.toThrow(TypeError);
    await expect(openModel("not base64 !!")).rejects.toThrow(/not a model file/);
    await expect(openModel(new Uint8Array(0))).rejects.toThrow(/not a model file/);
  });

  it("is read from bytes that do not start at an even place", () => {
    const moved = new Uint8Array(bytes.length + 1);
    moved.set(bytes, 1);
    expect(loadModel(moved.subarray(1)).words).toBe(model.words);
  });
});

describe("memory", () => {
  it("keeps no view of the file it was read from", () => {
    expect(model.kind.buffer.byteLength).toBe(model.kind.length);
  });
});
