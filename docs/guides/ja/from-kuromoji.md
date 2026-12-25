---
title: "kuromojiからの移行"
section: how-to
order: 7
description: "kuromojiでよくする五つのことを、二つのプログラムを並べて示します。"
---

`kuromoji` でよくする五つのことを、二つのプログラムを並べて示します。例と出力はすべて `test/guides.test.ts` が `kuromoji` 0.1.2 とこのパッケージで実行して確かめます。`//>` で始まる行が出力です。

## Nodeで読み込む

`kuromoji` は辞書ファイルのフォルダーを読み、終わるとコールバックを呼びます。このパッケージはモデルを一つ、ほかのモジュールと同じように読み込みます。そのあとは待たずに使えます。

```js setup no-run
import kuromoji from "kuromoji";
import { openModel, read, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

// kuromoji
const tokenizer = await new Promise((resolve, reject) => {
  kuromoji.builder({ dicPath: "node_modules/kuromoji/dict" }).build((error, built) => {
    if (error) reject(error);
    else resolve(built);
  });
});

// kirimoji
const model = await openModel(data);
```

以下の例は、このコードの続きです。

## 1. 単語に分ける

```js no-run
const text = "東京へ行きました。";
console.log(tokenizer.tokenize(text).map((token) => token.surface_form).join(" | "));
console.log(split(model, text).map((word) => word.surface).join(" | "));
//> 東京 | へ | 行き | まし | た | 。
//> 東京 | へ | 行き | まし | た | 。
```

Kirimojiの標準の単位は `kuromoji` より短く、接尾辞も一つの単語になります。長い単位を指定すると、名詞の接頭辞と接尾辞がまとまります。検索、単語数のカウント、辞書を引くときに向いています。

```js no-run
console.log(tokenizer.tokenize("図書館で勉強した").map((token) => token.surface_form).join(" | "));
console.log(split(model, "図書館で勉強した").map((word) => word.surface).join(" | "));
console.log(split(model, "図書館で勉強した", { units: "long" }).map((word) => word.surface).join(" | "));
//> 図書館 | で | 勉強 | し | た
//> 図書 | 館 | で | 勉強 | し | た
//> 図書館 | で | 勉強 | し | た
```

長い単位でも、IPADICの単語とぴったり同じにはなりません。人、者、性、的 は前の単語にまとめます。`kuromoji` はこれらをよく分けます。敬称、複数を表す接尾辞、地名の後ろに付く語は分けたままで、腕と時計のような二つの名詞も分けたままです。ニュース1,000文では、`kuromoji` の単語と同じになる割合は、短い単位で<!--f:units.news.short-->94.0%<!--/f-->、長い単位で<!--f:units.news.long-->89.8%<!--/f-->でした。日常の1,000文では<!--f:units.everyday.short-->94.4%<!--/f-->と<!--f:units.everyday.long-->93.0%<!--/f-->です。そのため、短い単位を標準にしています。

空白は、`kuromoji` では一つのトークンになり、このパッケージはトークンとして返しません。どの単語にも位置 `start` と `end`（0から数え、そのまま `slice` に使えます）があります。`kuromoji` の `word_position` は1から数えた始まりの位置です。

```js no-run
const spaced = "猫と 犬";
console.log(tokenizer.tokenize(spaced).map((token) => `${token.surface_form}@${token.word_position}`).join(" | "));
console.log(split(model, spaced).map((word) => `${word.surface}@${word.start}-${word.end}`).join(" | "));
//> 猫@1 | と@2 |  @3 | 犬@4
//> 猫@0-1 | と@1-2 | 犬@3-4
```

## 2. 読み

どちらも、単語の読みをカタカナで返します。このパッケージの読みは、かなで書くときの形です。`kuromoji` には発音を表す `pronunciation`（トーキョー）もありますが、このパッケージにはありません。

```js no-run
const sentence = "私は日本で大きい犬を飼っている。";
console.log(tokenizer.tokenize(sentence).map((token) => token.reading).join(" "));
console.log(split(model, sentence).map((word) => word.reading).join(" "));
//> ワタシ ハ ニッポン デ オオキイ イヌ ヲ カッ テ イル 。
//> ワタシ ハ ニホン デ オオキイ イヌ ヲ カッ テ イル
```

記号の読みは、`kuromoji` ではその記号、このパッケージでは空の文字列です。文章全体の読みには `read` を使います。モデルと文章を渡します。数と助数詞も読みます。

```js no-run
const counted = "3本の鉛筆を1人で使った。";
console.log(tokenizer.tokenize(counted).map((token) => token.reading ?? token.surface_form).join(""));
console.log(read(model, counted, { script: "katakana" }));
//> 3ホンノエンピツヲ1ニンデツカッタ。
//> サンボンノエンピツヲヒトリデツカッタ。
```

## 3. 辞書形

`basic_form` は `base` にあたります。

```js no-run
const past = "昨日は寒くなかったので、歩いて帰りました。";
console.log(tokenizer.tokenize(past).map((token) => token.basic_form).join(" "));
console.log(split(model, past).map((word) => word.base).join(" "));
//> 昨日 は 寒い ない た ので 、 歩く て 帰る ます た 。
//> 昨日 は 寒い ない た の だ 、 歩く て 帰る ます た 。
```

## 4. 品詞

`kuromoji` はIPADICの品詞名を `pos` と `pos_detail_1`〜`3` で返します。このパッケージはUniDicの品詞名の上の二階層を、一つの文字列で返します。

```js no-run
const mixed = "これは静かな図書館です。";
console.log(tokenizer.tokenize(mixed).map((token) => `${token.surface_form}:${token.pos}-${token.pos_detail_1}`).join(" "));
console.log(split(model, mixed).map((word) => `${word.surface}:${word.pos}`).join(" "));
//> これ:名詞-代名詞 は:助詞-係助詞 静か:名詞-形容動詞語幹 な:助動詞-* 図書館:名詞-一般 です:助動詞-* 。:記号-句点
//> これ:代名詞 は:助詞-係助詞 静か:形状詞-一般 な:助動詞 図書:名詞-普通名詞 館:接尾辞-名詞的 です:助動詞 。:補助記号-句点
```

内容語だけを残すには、`pos` の先頭を調べます。

```js no-run
const content = /^(名詞|動詞|形容詞|形状詞|副詞)/;
const story = "赤い花が静かに咲いた。";
console.log(tokenizer.tokenize(story).filter((t) => /^(名詞|動詞|形容詞|副詞)/.test(t.pos)).map((t) => t.basic_form).join(" "));
console.log(split(model, story).filter((word) => content.test(word.pos)).map((word) => word.base).join(" "));
//> 赤い 花 静か 咲く
//> 赤い 花 静か 咲く
```

## 5. ふりがな

`kuromoji` にはふりがなの機能がありません。`kuroshiro` を加える（[kuroshiroからの移行](from-kuroshiro.md)）か、トークンごとの読みをかなも含めて付けることになります。このパッケージの `rubyHtml` は漢字の上だけに読みを付けます。`furigana` は同じ内容を部品として返すので、自分で描けます。

```js no-run
const shop = "食べ物を買う";
console.log(tokenizer.tokenize(shop).map((token) => `${token.surface_form}(${token.reading})`).join(""));
console.log(rubyHtml(model, shop));
//> 食べ物(タベモノ)を(ヲ)買う(カウ)
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
```

## ブラウザーで読み込む

`kuromoji` はスクリプトを読み込み、指定したフォルダーから辞書ファイルを十二個取得します。

```html kuromoji
<script src="/node_modules/kuromoji/build/kuromoji.js"></script>
<script type="module">
  kuromoji.builder({ dicPath: "/node_modules/kuromoji/dict/" }).build((error, tokenizer) => {
    document.body.textContent = tokenizer.tokenize("東京へ行く").map((token) => token.surface_form).join(" | ");
  });
</script>
```

このパッケージはESモジュールです。バンドラーを使う場合は、上の `import` だけで動きます。使わない場合は、import mapでパッケージの場所を指定します。

```html kirimoji
<script type="importmap">
  {
    "imports": {
      "@johnmorrisdotca/kirimoji": "/dist/index.js",
      "@johnmorrisdotca/kirimoji/models/m": "/dist/models/m.js"
    }
  }
</script>
<script type="module">
  import { openModel, split } from "@johnmorrisdotca/kirimoji";
  import data from "@johnmorrisdotca/kirimoji/models/m";

  const model = await openModel(data);
  document.body.textContent = split(model, "東京へ行く").map((word) => word.surface).join(" | ");
</script>
```

どちらのページも `東京 | へ | 行く` と表示します（`test/browser-guides.mjs` で確認しています）。例のアドレスは、パッケージをコピーして自分のサーバーに置いた場合のものです。

## 項目の対応

| `kuromoji` のトークン | kirimojiの `Word` | 補足 |
| --- | --- | --- |
| `surface_form` | `surface` | |
| `reading` | `reading` | カタカナ。記号とアルファベットでは空です。 |
| `pronunciation` | なし | 発音を知りたいときは、`read(model, text, { script: "latin" })` でローマ字にします。 |
| `basic_form` | `base` | ほかに形がないときは `*` ではなく表記そのものです。 |
| `pos`, `pos_detail_1` | `pos` | UniDicの名前を `-` でつなぎます。 |
| `pos_detail_2`, `pos_detail_3` | なし | |
| `conjugated_type`, `conjugated_form` | なし | モデルに入れていません。 |
| `word_type` | `known` | 辞書にない単語は `false` です。 |
| `word_position` | `start`, `end` | 0から数え、終わりの位置もあります。 |
| `word_id` | なし | |

## 品詞の対応

| IPADIC（`kuromoji`） | UniDic（このパッケージ） |
| --- | --- |
| 名詞-一般、名詞-サ変接続 | 名詞-普通名詞 |
| 名詞-固有名詞 | 名詞-固有名詞 |
| 名詞-数 | 名詞-数詞 |
| 名詞-代名詞 | 代名詞 |
| 名詞-形容動詞語幹 | 形状詞-一般 |
| 名詞-接尾、動詞-接尾 | 接尾辞-名詞的、接尾辞-動詞的 |
| 接頭詞 | 接頭辞 |
| 動詞-自立、動詞-非自立 | 動詞-一般、動詞-非自立可能 |
| 形容詞-自立、形容詞-非自立 | 形容詞-一般、形容詞-非自立可能 |
| 助詞-格助詞（連体化の の を含む） | 助詞-格助詞 |
| 助詞-係助詞、助詞-接続助詞、助詞-終助詞 | 同じ |
| 助詞-副助詞 | 助詞-副助詞 |
| 助動詞 | 助動詞 |
| 副詞、連体詞、接続詞 | 同じ |
| 感動詞、フィラー | 感動詞-一般、感動詞-フィラー |
| 記号 | 補助記号、記号 |

二つの辞書は、単語の区切り方も品詞の付け方も違います。この表は目安で、正確な置き換えではありません。

## 違うところ、ないもの

- **指定しないと、単語は短くなります。** 図書館は 図書 と 館 になります。`{ units: "long" }` を指定すると一語になります。
- **発音、活用の型、活用形はありません。** 必要な場合は `kuromoji` を使ってください。
- **ユーザー辞書はありません。** 自分で単語を追加することはできません。
- **読みや区切りが違う単語があります。** ふだんの読みを選びます（私は ワタシ）。となりの単語で決めるものもあります。
- **モデルの単語は<!--f:words.m-->214,000<!--/f-->語です。** めずらしい単語は入っていないことがあり、その場合は読みがありません。
- **算用数字で書いた数**は一語にまとめ、きまりに従って読みます。
