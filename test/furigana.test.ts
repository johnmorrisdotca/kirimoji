import { describe, expect, it } from "vitest";
import { furigana, rubyHtml } from "../src/furigana.js";
import type { Word } from "../src/split.js";

/** Words as split would give them, from "surface/reading/pos/base" (the last two may be left out). */
const words = (...list: string[]): [string, Word[]] => {
  let start = 0;
  const out = list.map((item): Word => {
    const [surface = "", reading = "", pos = "名詞-普通名詞", base = surface] = item.split("/");
    const word = { surface, start, end: start + surface.length, reading, base, pos, known: reading !== "" };
    start = word.end;
    return word;
  });
  return [out.map((word) => word.surface).join(""), out];
};

const shown = (...list: string[]): string =>
  furigana(...words(...list))
    .map((part) => (part.reading ? `[${part.text}|${part.reading}]` : part.text))
    .join("");

describe("furigana", () => {
  it.each([
    [["食べる/タベル"], "[食|た]べる"],
    [["東京/トウキョウ"], "[東京|とうきょう]"],
    [["今日/キョウ"], "[今日|きょう]"],
    [["大人/オトナ"], "[大人|おとな]"],
    [["受け付け/ウケツケ"], "[受|う]け[付|つ]け"],
    [["取り扱い/トリアツカイ"], "[取|と]り[扱|あつか]い"],
    [["引っ越し/ヒッコシ"], "[引|ひ]っ[越|こ]し"],
    [["お/オ", "母/カア", "さん/サン"], "お[母|かあ]さん"],
    [["人々/ヒトビト"], "[人々|ひとびと]"],
    [["時々/トキドキ"], "[時々|ときどき]"],
    [["三/サン", "人/ニン"], "[三|さん][人|にん]"],
    [["一/ヒト", "人/リ"], "[一人|ひとり]"],
    [["一/イチ", "日/ニチ"], "[一|いち][日|にち]"],
    [["1/", "月/ガツ", "一/ツイタ", "日/チ"], "1[月|がつ][一日|ついたち]"],
    [["二/ハタ", "十/", "歳/チ"], "[二十歳|はたち]"],
    [["消しゴム/ケシゴム"], "[消|け]しゴム"],
    [["カメラ/カメラ"], "カメラ"],
    [["これ/コレ", "は/ハ"], "これは"],
    [["𩸽/", "定食/テイショク"], "𩸽[定食|ていしょく]"],
    [["iPhone/", "15/ジュウゴ", "2/ニ", "台/ダイ"], "iPhone152[台|だい]"],
    [["X線/エックスセン"], "[X線|えっくすせん]"],
  ])("sets kana over %j", (list, expected) => {
    expect(shown(...list)).toBe(expected);
  });

  it("puts one reading over everything when the kana fit in two ways", () => {
    // い could end the reading of 生 or be the い written after it.
    expect(shown("生い立ち/オイイタチ")).toBe("[生い立|おいいた]ち");
  });

  it("keeps every offset in the text given, spaces and line ends included", () => {
    const [text, list] = words("食べる/タベル", "東京/トウキョウ");
    const spaced = `${text.slice(0, 3)} \n${text.slice(3)}`;
    const moved = [list[0] as Word, { ...(list[1] as Word), start: 5, end: 7 }];
    const parts = furigana(spaced, moved);
    expect(parts.map((part) => spaced.slice(part.start, part.end))).toEqual(parts.map((part) => part.text));
    expect(parts.map((part) => part.text).join("")).toBe(spaced);
  });

  it("escapes the text and the reading, and adds rp", () => {
    const html = rubyHtml([
      { text: `<img src=x onerror='a("&")'>`, start: 0, end: 0 },
      { text: "<本>", start: 0, end: 0, reading: `"ほ&ん'` },
    ]);
    expect(html).toBe(
      "&lt;img src=x onerror=&#39;a(&quot;&amp;&quot;)&#39;&gt;" +
        "<ruby>&lt;本&gt;<rp>(</rp><rt>&quot;ほ&amp;ん&#39;</rt><rp>)</rp></ruby>",
    );
  });
});
