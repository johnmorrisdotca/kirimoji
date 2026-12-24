import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { furigana, readModel, posName, read, readings, rubyHtml, split } from "../src/index.js";

const model = readModel(gunzipSync(readFileSync(new URL("../models/m.bin.gz", import.meta.url))));
const long = (text: string) => split(model, text, { units: "long" });

describe("one call from a model and a text", () => {
  const text = "図書館へ行った。\n本を読んだ。";

  it("gives what splitting first gives", () => {
    const words = split(model, text);
    expect(read(model, text, { script: "hiragana" })).toBe(read(text, words, { script: "hiragana" }));
    expect(readings(model, text, { script: "latin" })).toEqual(readings(text, words, { script: "latin" }));
    expect(furigana(model, text)).toEqual(furigana(text, words));
    expect(rubyHtml(model, text)).toBe(rubyHtml(furigana(text, words)));
  });

  it("passes the options to split", () => {
    expect(readings(model, "図書館", { script: "hiragana", units: "long" })).toHaveLength(1);
    expect(furigana(model, "図書館", { units: "long" })).toEqual(furigana("図書館", long("図書館")));
  });

  it("refuses words of another text", () => {
    const words = split(model, "東京へ行く");
    expect(() => read("京都へ行く", words, { script: "hiragana" })).toThrow(/not of this text/);
    expect(() => readings("京都へ行く", words, { script: "latin" })).toThrow(/not of this text/);
    expect(() => furigana("京都へ行く", words)).toThrow(/not of this text/);
  });

  it("takes some of a text's words, and figures written with a circle", () => {
    const words = split(model, "東京へ行く");
    expect(() => furigana("東京へ行く", words.slice(1))).not.toThrow();
    expect(() => read(model, "二○二四年", { script: "hiragana" })).not.toThrow();
    expect(() => read("二○二四年", split(model, "二○二四年"), { script: "hiragana" })).not.toThrow();
  });

  it("says what was wrong with the arguments", () => {
    expect(() => read(model, split(model, "本") as unknown as string, { script: "hiragana" })).toThrow(expect.objectContaining({ code: "bad-argument" }));
    expect(() => read("本", "本" as unknown as [], { script: "hiragana" })).toThrow(expect.objectContaining({ code: "bad-argument" }));
  });
});

describe("long units", () => {
  it.each([
    ["図書館", "図書館", "としょかん"],
    ["日本人", "日本人", "にっぽんじん|にほんじん"],
    ["大学生", "大学生", "だいがくせい"],
    ["本棚", "本棚", "ほんだな"],
    ["食べ物", "食べ物", "たべもの"],
    ["不可能", "不可能", "ふかのう"],
    ["科学者", "科学者", "かがくしゃ"],
    ["可能性", "可能性", "かのうせい"],
    ["洗濯機", "洗濯機", "せんたくき"],
    ["郵便局", "郵便局", "ゆうびんきょく"],
    ["日本語", "日本語", "にほんご"],
  ])("%s is one word", (text, surface, reading) => {
    const words = long(text);
    expect(words.map((word) => word.surface)).toEqual([surface]);
    expect(read(text, words, { script: "hiragana" })).toMatch(new RegExp(`^(${reading})$`));
    expect(words[0]?.pos.startsWith("名詞") || words[0]?.pos.startsWith("形状詞")).toBe(true);
    expect(words[0]?.base).toBe(surface);
  });

  it.each([
    ["田中さん", ["田中", "さん"]],
    ["子供たち", ["子供", "たち"]],
    ["東京都", ["東京", "都"]],
    ["お茶", ["お", "茶"]],
    ["腕時計", ["腕", "時計"]],
  ])("keeps %s apart", (text, surfaces) => {
    expect(long(text).map((word) => word.surface)).toEqual(surfaces);
  });

  it("reads 体中 as からだじゅう in either mode", () => {
    expect(read(model, "体中が痛い", { script: "hiragana" })).toBe("からだじゅうがいたい");
    expect(read(model, "体中が痛い", { script: "hiragana", units: "long" })).toBe("からだじゅうがいたい");
  });

  it("changes nothing by default", () => {
    expect(split(model, "図書館").map((word) => word.surface)).toEqual(["図書", "館"]);
  });

  it("keeps every place in the text", () => {
    const text = "不可能ではないと科学者の田中さんが言った。";
    for (const word of long(text)) expect(text.slice(word.start, word.end)).toBe(word.surface);
  });
});

describe("Latin letters", () => {
  it.each([
    ["SMBCへ行く", "SMBC"],
    ["ChatGPTに聞く", "ChatGPT"],
    ["Günterが来た", "Günter"],
    ["ＮＨＫの番組", "ＮＨＫ"],
  ])("keeps the run in %s whole", (text, run) => {
    expect(split(model, text)[0]?.surface).toBe(run);
  });

  it("still ends a run where the letters end", () => {
    expect(split(model, "Tシャツを買う").map((word) => word.surface)).toEqual(["T", "シャツ", "を", "買う"]);
  });
});

describe("posName", () => {
  it("names every part of speech the model has", () => {
    for (const pos of model.pos) expect(posName(pos), pos).toMatch(/^[a-z ]+$/);
  });

  it("leaves what it does not know", () => {
    expect(posName("?")).toBe("?");
  });
});
