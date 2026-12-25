import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { readModel, read, split } from "../src/index.js";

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

// A number before a counter whose sound changes it, and the reading of the two.
const counted = `一周:いっしゅう 一周年:いっしゅうねん 一周忌:いっしゅうき 一周目:いっしゅうめ 六周年:ろくしゅうねん
八周年:はっしゅうねん 十周年:じゅっしゅうねん 一社:いっしゃ 八社:はっしゃ 十社:じゅっしゃ 一戦:いっせん 一勝:いっしょう
一敗:いっぱい 三敗:さんぱい 六敗:ろっぱい 十敗:じゅっぱい 一県:いっけん 六県:ろっけん 一区:いっく 一校:いっこう
六校:ろっこう 一隻:いっせき 八隻:はっせき 一世紀:いっせいき 一カ国:いっかこく 六カ国:ろっかこく 十カ国:じゅっかこく
一カ所:いっかしょ 八カ所:はっかしょ 一丁目:いっちょうめ 八丁目:はっちょうめ 一着:いっちゃく 一曲:いっきょく
六局:ろっきょく 一期:いっき 一首:いっしゅ 一世帯:いっせたい 十世帯:じゅっせたい 一票:いっぴょう 三票:さんびょう
八票:はっぴょう 一品:いっぴん 一編:いっぺん 三遍:さんべん 第一章:だいいっしょう 一種類:いっしゅるい 十項目:じゅっこうもく
一車線:いっしゃせん 百敗:ひゃっぱい 8通:はっつう 世界一周:せかいいっしゅう`;

// Numbers whose sound does not change, and words that only look like a number and a counter.
const unchanged = `二周:にしゅう 三周:さんしゅう 五社:ごしゃ 六社:ろくしゃ 九戦:きゅうせん 二敗:にはい 四県:よんけん
二区:にく 七校:ななこう 二カ国:にかこく 三カ所:さんかしょ 六丁目:ろくちょうめ 百周:ひゃくしゅう 二票:にひょう
五項目:ごこうもく 一時:いちじ 一番:いちばん 一対一:いちたいいち 一方:いっぽう 一切:いっさい
一生:いっしょう 一斉:いっせい 一体:いったい 一月:いちがつ 一年:いちねん 一円:いちえん 一人:ひとり 一度:いちど
一台:いちだい 一枚:いちまい 一会社:いちかいしゃ 何色:なにいろ 何者:なにもの 何事:なにごと 何度:なんど 三通り:さんどおり`;

// The short names of countries, and words spelled with the same kanji.
const countries = `英政府:えいせいふ 仏政府:ふつせいふ 独首相:どくしゅしょう 露大統領:ろだいとうりょう 韓政府:かんせいふ
韓大統領:かんだいとうりょう 伊首相:いしゅしょう 豪政府:ごうせいふ 加政府:かせいふ 印政府:いんせいふ 中政府:ちゅうせいふ
英仏:えいふつ 英独仏:えいどくふつ 日米韓:にちべいかん 日ロ関係:にちろかんけい 米印両政府:べいいんりょうせいふ 米台関係:べいたいかんけい
米印を付ける:こめじるしをつける 印を付ける:しるしをつける`;

// Words whose usual reading was lost, and others spelled with the same kanji.
const usual = `百花:ひゃっか 百花繚乱:ひゃっかりょうらん 行革:ぎょうかく 采女:うねめ 浅草寺:せんそうじ 嵯峨嵐山:さがあらしやま 上京区:かみぎょうく
中京区:なかぎょうく 下京区:しもぎょうく 上京する:じょうきょうする 浅草の寺:あさくさのてら 嵐と山:あらしとやま`;

// Words any reader tries first: counted things that are also names, 仏, 神様, 米子, and compounds said one way.
const first = `三本:さんぼん 二本:にほん 五本:ごほん 八本:はっぽん 三枚:さんまい 二宮:にのみや 五十嵐:いがらし
仏様:ほとけさま 神様仏様:かみさまほとけさま 神様:かみさま 仏の顔:ほとけのかお 仏大統領:ふつだいとうりょう 仏料理:ふつりょうり
米を研ぐ:こめをとぐ 米子:よなご 米子市:よなごし 米子城:よなごじょう 米子駅:よなごえき 米油:こめあぶら 大山倍達:おおやまますたつ
保険金:ほけんきん お金:おかね 保険会社:ほけんがいしゃ 東京の会社:とうきょうのかいしゃ 有力者:ゆうりょくしゃ 建造物:けんぞうぶつ
出版物:しゅっぱんぶつ 土産物:みやげもの 被告人:ひこくにん 第一人者:だいいちにんしゃ 一人:ひとり 今年度:こんねんど 数日:すうじつ 町議会:ちょうぎかい`;

// The same in sentences: what each sentence's reading has in it.
const countedInText = `コースを一周した。=いっしゅう
開業一周年を迎えた。=いっしゅうねん
祖母の一周忌を営んだ。=いっしゅうき
結婚十周年を祝う。=じゅっしゅうねん
選手は八周を走った。=はっしゅう
一社だけが応じた。=いっしゃ
八社が入札に参加した。=はっしゃ
十社を超える企業が集まった。=じゅっしゃ
初めの一戦を落とした。=いっせん
今季の一勝を挙げた。=いっしょう
痛い一敗を喫した。=いっぱい
三敗で並んだ。=さんぱい
六敗目を喫した。=ろっぱい
一県だけが反対した。=いっけん
東京一区から出馬する。=いっく
市内の一校が優勝した。=いっこう
不審船一隻を確認した。=いっせき
一世紀の歴史がある。=いっせいき
欧州の一カ国が離脱した。=いっかこく
十カ国の首脳が集まる。=じゅっかこく
市内八カ所で工事をする。=はっかしょ
大手町一丁目で火災があった。=いっちょうめ
新しい上着を一着買った。=いっちゃく
最後に一曲歌った。=いっきょく
一期目の任期を終える。=いっき
全国で一世帯あたりの支出が減った。=いっせたい
一票の格差を問う裁判だ。=いっぴょう
三票の差で敗れた。=さんびょう
料理を一品追加した。=いっぴん
短編を一編読んだ。=いっぺん
第一章を書き終えた。=いっしょう
一種類だけ残った。=いっしゅるい
十項目の提案をまとめた。=じゅっこうもく`;

const unchangedInText = `二周目に入った。=にしゅう
開業三周年の記念品。=さんしゅうねん
五社が合併した。=ごしゃ
六社が値上げした。=ろくしゃ
二敗で首位を追う。=にはい
四県で大雨になった。=よんけん
二区で当選した。=にく
二カ国が条約を結んだ。=にかこく
三カ所で停電した。=さんかしょ
六丁目の交差点。=ろくちょうめ
二票の差で決まった。=にひょう
五項目の要求を出した。=ごこうもく
一番早く着いた。=いちばん
一対一で話し合った。=いちたいいち
一方で反対の声もある。=いっぽう
一切の説明がなかった。=いっさい
一生忘れない。=いっしょう
店が一斉に閉まった。=いっせい
一体何があったのか。=いったい
一月に雪が降った。=いちがつ
一年が過ぎた。=いちねん
一円も払わない。=いちえん
一人で暮らしている。=ひとり
一度だけ会った。=いちど
車を一台借りた。=いちだい
切手を一枚貼る。=いちまい
何色が好きですか。=なにいろ
彼は何者なのか。=なにもの
何事もなかった。=なにごと
何度も読み返した。=なんど
三通りの方法がある。=さんどおり
九戦して負けなしだ。=きゅうせん
七校が参加した。=ななこう`;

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

  const check = (rows: string): void => {
    const got = rows.split(/\s+/).map((row) => {
      const text = row.split(":")[0] as string;
      return `${text}:${read(text, split(model, text), { script: "hiragana" })}`;
    });
    expect(got.join(" ")).toBe(rows.replace(/\s+/g, " "));
  };

  it("reads the short names of countries", () => check(countries));

  it("gives words their usual reading", () => check(usual));

  it("reads the words tried first", () => check(first));

  it("changes the sound of a number before its counter", () => check(counted));

  it("leaves the other numbers and words alone", () => check(unchanged));

  it("does both in sentences", () => {
    const wrong = `${countedInText}\n${unchangedInText}`.split("\n").filter((row) => {
      const [text, reading] = row.split("=") as [string, string];
      return !read(text, split(model, text), { script: "hiragana" }).replace(/ /g, "").includes(reading);
    });
    expect(wrong).toEqual([]);
  });
});
