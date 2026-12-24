import { describe, expect, it } from "vitest";
import { toLatin } from "../src/latin.js";
import { read, readings } from "../src/read.js";
import type { Word } from "../src/split.js";

const words = (...list: string[]): [string, Word[]] => {
  let start = 0;
  const out = list.map((item): Word => {
    const [surface = "", marked = "", pos = "名詞-普通名詞", base = surface] = item.split("/");
    const [first = "", second] = marked.split("'");
    const reading = first + (second ?? "");
    const apart = second === undefined ? undefined : [first.length];
    const word = { surface, start, end: start + surface.length, reading, apart, base, pos, known: reading !== "" };
    start = word.end;
    return word;
  });
  return [out.map((word) => word.surface).join(""), out];
};
const latin = (...list: string[]): string => read(...words(...list), { script: "latin" });

describe("toLatin", () => {
  it.each([
    ["し ち つ ふ じ", "shi chi tsu fu ji"],
    ["しゃ しゅ ちょ じゃ きゃ りょ", "sha shu cho ja kya ryo"],
    ["とうきょう おおさか すうがく おかあさん おねえさん", "tōkyō ōsaka sūgaku okāsan onēsan"],
    ["らーめん びーる", "rāmen bīru"],
    ["せんせい おいしい", "sensei oishii"],
    ["こんや しんいち こんにゃく こんぶ", "kon'ya shin'ichi konnyaku konbu"],
    ["まっちゃ がっこう ざっし いっぽん", "matcha gakkō zasshi ippon"],
    ["ふぁいる てぃー ゔぁいおりん", "fairu tī vaiorin"],
  ])("writes %s", (kana, expected) => {
    expect(kana.split(" ").map((one) => toLatin(one)).join(" ")).toBe(expected);
  });
});

describe("read", () => {
  it("gives hiragana and katakana, keeping the spaces and marks of the text", () => {
    const [text, list] = words("東京/トウキョウ", "の/ノ/助詞-格助詞", "カメラ/カメラ", "。//補助記号-句点");
    expect(read(text, list, { script: "hiragana" })).toBe("とうきょうのかめら。");
    expect(read(text, list, { script: "katakana" })).toBe("トウキョウノカメラ。");
  });

  it("says the particles は, へ and を as wa, e and o", () => {
    expect(
      latin("私/ワタシ", "は/ハ/助詞-係助詞", "本/ホン", "を/ヲ/助詞-格助詞", "駅/エキ", "へ/ヘ/助詞-格助詞"),
    ).toBe("watashi wa hon o eki e");
  });

  it("joins what belongs to a verb, and keeps です and particles apart", () => {
    expect(latin("食べ/タベ/動詞-一般/食べる", "まし/マシ/助動詞/ます", "た/タ/助動詞/た")).toBe("tabemashita");
    expect(latin("読ん/ヨン/動詞-一般/読む", "で/デ/助詞-接続助詞", "いる/イル/動詞-非自立可能")).toBe("yonde iru");
    expect(latin("行っ/イッ/動詞-非自立可能/行く", "た/タ/助動詞")).toBe("itta");
    expect(latin("学生/ガクセイ", "です/デス/助動詞/です")).toBe("gakusei desu");
    expect(latin("田中/タナカ/名詞-固有名詞", "さん/サン/接尾辞-名詞的")).toBe("tanaka-san");
  });

  it("keeps a vowel marked apart from the one before it", () => {
    expect(latin("思う/オモ'ウ/動詞-一般/思う")).toBe("omou");
    expect(latin("行こう/イコウ/動詞-非自立可能/行く")).toBe("ikō");
  });

  it("reads figures that count something, and leaves the others", () => {
    expect(latin("iPhone/", " /", "15/ジュウゴ")).toContain("15");
    expect(latin("2/ニ", "台/ダイ")).toBe("nidai");
  });

  it("keeps the place of every piece in the text", () => {
    const [text, list] = words("食べ/タベ/動詞-一般/食べる", "た/タ/助動詞", "。//補助記号-句点");
    expect(readings(text, list, { script: "latin" })).toEqual([
      { start: 0, end: 3, text: "tabeta", space: "" },
      { start: 3, end: 4, text: ".", space: "" },
    ]);
  });
});
