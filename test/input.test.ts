import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { dictionaryOf } from "../src/model.js";
import { furigana, KirimojiError, wordsAt, readModel, openModel, posName, read, readings, rubyHtml, type Script, split } from "../src/index.js";

const file = readFileSync(new URL("../models/m.bin.gz", import.meta.url));
const bytes = gunzipSync(file);
const model = readModel(bytes);
const surfaces = (text: string) => split(model, text).map((word) => word.surface);
const hiragana = (text: string) => read(model, text, { script: "hiragana" });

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
    expect(read(model, `本${space}本`, { script: "latin" })).toBe(`hon${space}hon`);
  });
});

describe("names that every object has", () => {
  it.each(["東京constructor", "未constructor", "既toString", "東京valueOf", "お__proto__"])("reads %s", (text) => {
    for (const script of ["hiragana", "latin"] as const) expect(read(model, text, { script })).not.toContain("function");
    for (const word of split(model, text)) expect(typeof word.reading).toBe("string");
  });

  it("are no part of speech", () => {
    expect(posName("constructor")).toBe("constructor");
    expect(posName("toString-x")).toBe("toString-x");
  });
});

describe("what is asked wrongly", () => {
  it("refuses a script, units or a text it does not know", () => {
    expect(() => read(model, "本", { script: "romaji" as Script })).toThrow(/hiragana/);
    expect(() => read(model, "本", "latin" as unknown as object)).toThrow(/object/);
    expect(() => readings(model, "本", { script: "" as Script })).toThrow(KirimojiError);
    expect(() => split(model, "本", { units: "Long" as "long" })).toThrow(/units/);
    expect(() => split(model, 5 as unknown as string)).toThrow(KirimojiError);
    expect(() => split({ words: 1 }, "本")).toThrow(/openModel or readModel/);
  });

  it("refuses words out of order", () => {
    const words = split(model, "本を読む");
    expect(() => furigana("本を読む", [...words].reverse())).toThrow(/order/);
    expect(() => read("本を読む", words.slice(0, 1).concat(words.slice(0, 1)), { script: "hiragana" })).toThrow(/order/);
  });

  it("aligns a reading that does not fit in good time", () => {
    // Without remembering what fits nowhere, this takes some C(42, 11) tries.
    const surface = `${"漢あ".repeat(11)}い`;
    const word = { surface, start: 0, end: surface.length, reading: "あ".repeat(42), base: surface, pos: "", known: true };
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
      read(model, text, { script: "latin" });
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
    expect(() => readModel(bytes.subarray(0, length))).toThrow(/not a model file|cut short/);
  });

  it("is refused with bytes after its end", () => {
    const longer = new Uint8Array(bytes.length + 1);
    longer.set(bytes);
    expect(() => readModel(longer)).toThrow(/not a model file|cut short/);
  });

  it("is refused when newer, saying so", () => {
    expect(() => readModel(changed('"format":2', '"format":3'))).toThrow(/newer/);
  });

  it("is refused when it is something else", () => {
    expect(() => readModel(new TextEncoder().encode("<!DOCTYPE html><title>404</title>"))).toThrow(/not a model file/);
  });

  it("says what is wrong when opening it", async () => {
    await expect(openModel(file.subarray(0, 1000))).rejects.toThrow(/cut short/);
    await expect(openModel(undefined as unknown as string)).rejects.toMatchObject({ code: "bad-argument" });
    await expect(openModel("not base64 !!")).rejects.toThrow(/not a model file/);
    await expect(openModel(new Uint8Array(0))).rejects.toThrow(/not a model file/);
  });

  it("is refused when one byte has changed", () => {
    for (const at of [4 + header + 1, bytes.length >> 1, bytes.length - 5, bytes.length - 1]) {
      const damaged = new Uint8Array(bytes);
      damaged[at] = (damaged[at] as number) ^ 1;
      expect(() => readModel(damaged)).toThrow(expect.objectContaining({ code: "model-damaged" }));
    }
  });

  it("says which kind of wrong it is", () => {
    expect(() => readModel(bytes.subarray(0, 100_000))).toThrow(expect.objectContaining({ code: "model-cut-short" }));
    expect(() => readModel(new Uint8Array(9))).toThrow(expect.objectContaining({ code: "not-a-model" }));
    expect(() => readModel("abc" as unknown as Uint8Array)).toThrow(expect.objectContaining({ code: "bad-argument" }));
  });

  it("is read from bytes that do not start at an even place", () => {
    const moved = new Uint8Array(bytes.length + 1);
    moved.set(bytes, 1);
    expect(readModel(moved.subarray(1)).words).toBe(model.words);
  });
});

describe("memory", () => {
  it("keeps no view of the file it was read from", () => {
    const { kind } = dictionaryOf(model);
    expect(kind.buffer.byteLength).toBe(kind.length);
  });
});

describe("the dictionary form of Latin letters", () => {
  it("is as wide as the word was typed", () => {
    expect(split(model, "T ABC").map((word) => word.base)).toEqual(["T", "ABC"]);
    expect(split(model, "Ｔ ＡＢＣ").map((word) => word.base)).toEqual(["Ｔ", "ＡＢＣ"]);
  });
});

describe("wordsAt", () => {
  it("gives the dictionary words at a place, cheapest first", () => {
    const found = wordsAt(model, "東京都へ", 1);
    expect(found.map((word) => word.surface)).toContain("京都");
    expect(found.every((word) => "京都へ".startsWith(word.surface))).toBe(true);
    expect(found.map((word) => word.cost)).toEqual(found.map((word) => word.cost).toSorted((a, b) => a - b));
  });

  it("counts places in the text as typed", () => {
    expect(wordsAt(model, "ｶﾞｯｺｳへ", 5)[0]?.surface).toBe("へ");
    expect(wordsAt(model, "本", 1)).toEqual([]);
    expect(wordsAt(model, "本", -1)).toEqual([]);
  });
});

describe("half a character written in two", () => {
  it.each(["abc \uD83Dxyz def", "a\uD800bc", "\uD800 ab", "本\uDC00を読む", "\uD800"])("loses nothing: %j", (text) => {
    holds(text);
    expect(surfaces(text).join("")).toBe(text.replaceAll(" ", ""));
  });
});

describe("emoji made of several code points", () => {
  const emoji = ["👨‍👩‍👧", "👍🏽", "🇯🇵", "❤️‍🔥", "☝🏽", "🏳️‍🌈", "1️⃣", "#️⃣", "🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}"];

  it.each(emoji)("%s is one word, unchanged when read", (one) => {
    for (const text of [one, `今日は${one}です`, `★${one}★`, `abc${one}12`]) {
      expect(surfaces(text)).toContain(one);
      expect(split(model, text, { units: "long" }).map((word) => word.surface)).toContain(one);
      for (const script of ["hiragana", "katakana", "latin"] as const) expect(read(model, text, { script })).toContain(one);
      holds(text);
    }
  });

  it("stay apart side by side", () => {
    expect(surfaces("🇯🇵🇨🇦👍🏽👍")).toEqual(["🇯🇵", "🇨🇦", "👍🏽", "👍"]);
    expect(surfaces("1️⃣2️⃣")).toEqual(["1️⃣", "2️⃣"]);
  });
});

describe("options that are no object", () => {
  it.each([null, "long", 1, []])("are refused by every function: %j", (options) => {
    const given = options as unknown as object;
    for (const call of [
      () => split(model, "図書館", given),
      () => read(model, "図書館", given),
      () => readings(model, "図書館", given),
      () => furigana(model, "図書館", given),
      () => rubyHtml(model, "図書館", given),
      () => read("図書館", split(model, "図書館"), given),
    ]) {
      expect(call).toThrow(expect.objectContaining({ name: "KirimojiError", code: "bad-argument" }));
    }
  });
});

describe("a model that is missing or not opened", () => {
  const refused = expect.objectContaining({ name: "KirimojiError", code: "bad-argument" });
  const any = (value: unknown) => value as never;

  it("is said briefly when the model's text is given unopened", () => {
    const data = "H4sIA".repeat(1000);
    for (const call of [() => split(any(data), "本"), () => wordsAt(any(data), "本", 0), () => read(any(data), "本")]) {
      expect(call).toThrow(refused);
      try {
        call();
      } catch (error) {
        expect((error as Error).message.length).toBeLessThan(200);
      }
    }
  });

  it.each([
    () => read(any("abc")),
    () => readings(any("abc")),
    () => furigana(any("abc")),
    () => rubyHtml(any("本")),
    () => rubyHtml(any([null])),
    () => read(any("abc"), any({})),
    () => read("abc", any([null])),
    () => furigana("abc", any([{}])),
    () => split(any(undefined), "本"),
    () => wordsAt(model, any(undefined), 0),
    () => wordsAt(model, "本", any(undefined)),
    () => posName(any(undefined)),
    () => posName("名詞", any("fr")),
  ])("is an error of this package: %s", (call) => {
    expect(call).toThrow(refused);
  });
});

describe("the words at a place", () => {
  it("takes a mark typed apart into its kana, as split does", () => {
    const text = "か\u3099っこうへ行く";
    const [word] = split(model, text);
    expect(wordsAt(model, text, 0).map((one) => one.surface)).toContain(word?.surface);
    expect(wordsAt(model, text, 2).every((one) => text.slice(2).startsWith(one.surface))).toBe(true);
    expect(wordsAt(model, text, 1)).toEqual([]);
  });
});
