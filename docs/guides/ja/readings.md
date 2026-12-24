---
title: "読みとふりがな"
section: how-to
order: 4
description: "文章をひらがな、カタカナ、ローマ字で読み、漢字にふりがなを付けます。長い語にもできます。"
---

ここの関数は、モデルと文章を受け取ります。`split` で分けた語がすでにあるときは、文章と語を渡します。別の文章の語を渡すと、エラーになります。

```js
import { furigana, openModel, read, readings, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);

console.log(read(model, "東京へ行きました。"));
console.log(read(model, "東京へ行きました。", { script: "katakana" }));
console.log(read(model, "東京へ行きました。", { script: "latin" }));
console.log(rubyHtml(model, "食べる"));
console.log(furigana(model, "食べる").map((part) => [part.text, part.reading ?? "-"].join(":")).join(" "));
console.log(readings(model, "雨が降る", { script: "hiragana" }).map((piece) => piece.text).join(" "));
//> とうきょうへいきました。
//> トウキョウヘイキマシタ。
//> tōkyō e ikimashita.
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べる
//> 食:た べる:-
//> あめ が ふる
```

`rubyHtml` は文章と読みをエスケープします。入力にタグがあっても、表示されるだけで実行されません。

## ローマ字

ヘボン式です。長い o と u には記号を付け（ō、ū）、えい と いい は ei と ii、助詞の は・へ・を は wa・e・o、母音や y の前の ん は n' です。動詞に続く部分はつなげて書き（tabemashita）、助詞と です は離します。

## 長い語

辞書の語は短く、図書館は 図書 と 館 に分かれます。検索、単語の数え上げ、辞書引きには、長い語を指定します。

```js
import { openModel, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);
const text = "大学生が図書館で経済的な本を読む";

console.log(split(model, text).map((word) => word.surface).join(" | "));
console.log(split(model, text, { units: "long" }).map((word) => word.surface).join(" | "));
//> 大学 | 生 | が | 図書 | 館 | で | 経済 | 的 | な | 本 | を | 読む
//> 大学生 | が | 図書館 | で | 経済的 | な | 本 | を | 読む
```

長い語は、名詞の前に付く語と後ろに付く語、そして最後の漢字一字の名詞（洗濯機、郵便局、日本語）をまとめます。敬称（さん）、複数を表す語（たち）、地名の終わり（東京・都）、ていねいの「お」（お・茶）は分けたままです。そのほかの二つの名詞も分けたままです（腕・時計）。どの組が一語なのかを示す情報が、このパッケージにはないからです。
