import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { readModel, split } from "../src/index.js";

// Readings that news text asks for, with the model people are given. Skipped without it.
const file = new URL("../models/m.bin.gz", import.meta.url);

// 米 where it means America.
const america = `米政府は声明を出した。
米大統領が演説した。
米・カナダ軍が今年もサンタを追跡する。
米軍の部隊が到着した。
日米首脳会談が開かれる。
首相は来月訪米する。
米国内で反発が広がっている。
米中の対立が続く。
米司法省が調査を始めた。
米国務省の報道官が語った。
米議会は予算案を可決した。
価格は5億米ドルになる。
米航空宇宙局が写真を公開した。
米アップルは新製品を出した。
米Microsoftが買収に合意した。
米テスラの販売台数が減った。
米紙が一面で伝えた。
米メディアによると死者は3人だ。
米側は回答を避けた。
米系企業の進出が相次ぐ。
米製の戦闘機を購入する。
米兵が基地の外で拘束された。
米連邦準備制度理事会が会合を開いた。
米財務長官が来日した。
米最高裁が判断を示した。
米商務省が統計をまとめた。
米西海岸で山火事が広がった。
米5紙が社説で批判した。
米と中国の貿易協議が再開した。
中国と米の外相が会った。
米と韓国は合同訓練を始めた。
米は関税をさらに引き上げた。
米が利上げを発表した。
米、対中制裁を強化へ
米の関税措置に各国が反発した。
中国は米を批判した。
北朝鮮は米が脅威だと主張した。
一方米政府は否定した。
ハーバード大（米）の研究チームが発表した。
日・米の防衛相が協議した。
米英仏の三カ国が共同声明を出した。
今年も一緒にサンタ追跡　米・カナダ軍
在日米軍の司令官が謝罪した。
親米政権が誕生した。
欧米の株価が下落した。
渡米して研究を続ける。`;

// 米 where it is rice, and the words made of it.
const rice = `お米を買いました。
米を炊くのを忘れた。
近所の米屋は日曜も開いている。
新米の季節になった。
白米より玄米が好きだ。
米を研いでから水に浸す。
おいしい米を作りたい。
米が高くて困る。
米は日本の主食です。
米の値段がまた上がった。
お米券を配る自治体がある。
米と麦を育てている。
米や野菜を送ってもらった。
米騒動は大正時代に起きた。
米相場が大きく動いた。
米農家の高齢化が進む。
米不足で棚が空になった。
米の収穫が始まった。
米を5キロ注文した。
米一粒も残さない。
日本の米は海外でも人気だ。
この米はうまい。
備蓄米の放出が決まった。
仁多米を取り寄せた。
米・麦・大豆の生産を支える。
アメリカから米を輸入した。
政府は米の価格を抑えたい。
今年は米がよくとれた。
祖父は米を作っている。
米びつに虫が出た。
米俵を担いで運んだ。
米ぬかで床を磨く。
米油で揚げると軽い。
米酢を少し加える。
米麹で甘酒を作る。
米2合に水を加える。
米を主食にする国は多い。
残った米を冷凍した。
米の品種を改良する。
タイの米は細長い。
古米の在庫が増えた。
精米したての米は香りがいい。
米料理の店に入った。
米粒が服についた。`;

describe.skipIf(!existsSync(file))("readings in news", () => {
  let model: ReturnType<typeof readModel>;
  beforeAll(() => {
    model = readModel(gunzipSync(readFileSync(file)));
  });
  /** The reading of every word that has 米 in it. */
  const said = (text: string): string =>
    split(model, text)
      .filter((word) => word.surface.includes("米"))
      .map((word) => word.reading)
      .join(" ");

  it("reads 米 as べい where it means America", () => {
    const wrong = america.split("\n").filter((text) => !said(text).includes("ベイ") || /コメ|マイ|ゴメ/.test(said(text)));
    expect(wrong).toEqual([]);
  });

  it("reads 米 as こめ or まい where it is rice", () => {
    const wrong = rice.split("\n").filter((text) => !/コメ|マイ|ゴメ/.test(said(text)) || /ベイ/.test(said(text)));
    expect(wrong).toEqual([]);
  });
});
