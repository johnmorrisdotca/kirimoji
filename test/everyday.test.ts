import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { readModel, read, split } from "../src/index.js";

// The readings of whole phrases, with the model people are given. Made by scripts/model.sh; skipped without it.
const file = new URL("../models/m.bin.gz", import.meta.url);

describe.skipIf(!existsSync(file))("everyday readings", () => {
  let model: ReturnType<typeof readModel>;
  beforeAll(() => {
    model = readModel(gunzipSync(readFileSync(file)));
  });
  const kana = (text: string): string => read(text, split(model, text), { script: "hiragana" }).replace(/[ 。、？]/g, "");
  const check = (rows: string): void => {
    const got = rows.split(" ").map((row) => `${row.split(":")[0]}:${kana(row.split(":")[0] as string)}`);
    expect(got.join(" ")).toBe(rows);
  };

  it("spells readings as kana does, not by their sound", () => {
    check("続く:つづく 近づく:ちかづく 気づく:きづく 片付け:かたづけ 小遣い:こづかい 鼻血:はなぢ 縮む:ちぢむ");
    check("大きい:おおきい 多い:おおい 通る:とおる 遠い:とおい 氷:こおり 十日:とおか 大阪:おおさか 狼:おおかみ");
    check("言う:いう 言った:いった 王子:おうじ 東京:とうきょう 先生:せんせい お姉さん:おねえさん 映画:えいが");
  });

  it("reads the everyday word, not the formal one", () => {
    check("私:わたし 私たち:わたしたち 日本:にほん 日本人:にほんじん 日本語:にほんご 明日:あした 今日:きょう");
    check("辛い料理:からいりょうり 一昨日:おととい 一昨年:おととし 明後日:あさって この間:このあいだ 他の人:ほかのひと");
  });

  it("reads 何 by what follows", () => {
    check("何を:なにを 何が:なにが 何も:なにも 何か:なにか 何から:なにから 何まで:なにまで 何より:なにより");
    check("何色:なにいろ 何気ない:なにげない 何一つ:なにひとつ 何とぞ:なにとぞ 何者:なにもの 何事:なにごと");
    check("何だ:なんだ 何です:なんです 何でしょう:なんでしょう 何の:なんの 何で:なんで 何と:なんと 何なら:なんなら");
    check("何人:なんにん 何時:なんじ 何日:なんにち 何本:なんぼん 何匹:なんびき 何杯:なんばい 何階:なんがい");
    check("何回:なんかい 何個:なんこ 何歳:なんさい 何月:なんがつ 何分:なんぷん 何年:なんねん 何枚:なんまい");
    check("何もない:なにもない 何にする:なににする 何をする:なにをする 何かある:なにかある 何ですか:なんですか");
    check("何百:なんびゃく 何千:なんぜん 何十:なんじゅう 何万:なんまん 何度:なんど 何曜日:なんようび");
  });

  it("reads 中 as じゅう where it means all through", () => {
    check("一日中:いちにちじゅう 一年中:いちねんじゅう 世界中:せかいじゅう 今日中:きょうじゅう 一晩中:ひとばんじゅう");
    check("午前中:ごぜんちゅう 仕事中:しごとちゅう 授業中:じゅぎょうちゅう");
  });

  it("says a word as its neighbours have it", () => {
    check("富士山:ふじさん 昨日本:きのうほん 時間通り:じかんどおり 睡眠不足:すいみんぶそく 大怪我:おおけが 箱:はこ");
    check("気に入る:きにいる 話し方:はなしかた 市場で:いちばで 株式市場:かぶしきしじょう 一歩:いっぽ 一切れ:ひときれ");
    check("背中を蹴られた:せなかをけられた 沈もう:しずもう 喋らない:しゃべらない");
  });

  it("reads fixed phrases, people and places by what stands beside them", () => {
    check("つかの間:つかのま 間もなく:まもなく 間に合う:まにあう あっという間に:あっというまに その間:そのあいだ");
    check("こちらの方はどなた:こちらのかたはどなた こちらの方へ:こちらのほうへ どの方ですか:どのかたですか");
    check("係の方に:かかりのかたに 女の方が来た:おんなのかたがきた どの方がいい:どのほうがいい");
    check("電車が空く:でんしゃがすく 席が空く:せきがあく お腹が空いた:おなかがすいた");
    check("寒気がする:さむけがする 寒気が南下する:かんきがなんかする 既読:きどく 既読する:きどくする");
    check("着替え:きがえ 味噌汁:みそしる 桜島:さくらじま 淡路島:あわじしま 硫黄島:いおうとう 屋久島:やくしま");
    check("惑わされる:まどわされる 掃いている:はいている 揺るがない:ゆるがない 慕われる:したわれる");
  });

  it("says a percentage, and writes 中 onto its word in Latin letters", () => {
    expect(kana("10%と5％")).toBe("じゅっぱーせんととごぱーせんと");
    const latin = (text: string): string => read(text, split(model, text), { script: "latin" });
    expect(latin("一日中")).toBe("ichinichijū");
    expect(latin("世界中")).toBe("sekaijū");
  });

  // Every counter after 1 to 10, 20 and 何.
  it.each([
    ["人", "ひとり ふたり さんにん よにん ごにん ろくにん ななにん はちにん きゅうにん じゅうにん にじゅうにん なんにん"],
    [
      "日",
      "いちにち ふつか みっか よっか いつか むいか なのか ようか ここのか とおか はつか なんにち",
    ],
    [
      "分",
      "いっぷん にふん さんぷん よんぷん ごふん ろっぷん ななふん はっぷん きゅうふん じゅっぷん にじゅっぷん なんぷん",
    ],
    [
      "本",
      "いっぽん にほん さんぼん よんほん ごほん ろっぽん ななほん はっぽん きゅうほん じゅっぽん にじゅっぽん なんぼん",
    ],
    [
      "匹",
      "いっぴき にひき さんびき よんひき ごひき ろっぴき ななひき はっぴき きゅうひき じゅっぴき にじゅっぴき なんびき",
    ],
    [
      "杯",
      "いっぱい にはい さんばい よんはい ごはい ろっぱい ななはい はっぱい きゅうはい じゅっぱい にじゅっぱい なんばい",
    ],
    [
      "階",
      "いっかい にかい さんがい よんかい ごかい ろっかい ななかい はっかい きゅうかい じゅっかい にじゅっかい なんがい",
    ],
    [
      "回",
      "いっかい にかい さんかい よんかい ごかい ろっかい ななかい はっかい きゅうかい じゅっかい にじゅっかい なんかい",
    ],
    ["個", "いっこ にこ さんこ よんこ ごこ ろっこ ななこ はっこ きゅうこ じゅっこ にじゅっこ なんこ"],
    [
      "歳",
      "いっさい にさい さんさい よんさい ごさい ろくさい ななさい はっさい きゅうさい じゅっさい はたち なんさい",
    ],
    [
      "時",
      "いちじ にじ さんじ よじ ごじ ろくじ しちじ はちじ くじ じゅうじ にじゅうじ なんじ",
    ],
    [
      "月",
      "いちがつ にがつ さんがつ しがつ ごがつ ろくがつ しちがつ はちがつ くがつ じゅうがつ にじゅうがつ なんがつ",
    ],
  ])("counts %s", (counter, expected) => {
    const numbers = "1 2 3 4 5 6 7 8 9 10 20 何".split(" ");
    expect(numbers.map((n) => kana(`${n}${counter}`)).join(" ")).toBe(expected);
  });
});
