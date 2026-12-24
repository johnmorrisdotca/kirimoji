---
title: "読みとふりがな"
section: how-to
order: 4
description: "文章をひらがな、カタカナ、ローマ字で読み、漢字にふりがなを付けます。長い単語に分けることもできます。"
---

ここで使う関数は、どれもモデルと文章を受け取ります。`split` の結果がすでにあるときは、代わりに文章と単語を渡します。別の文章の単語を渡すと、エラーになります。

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

ヘボン式です。長い o と u には記号を付け（ō、ū）、えい と いい は ei と ii、助詞の は・へ・を は wa・e・o、母音や y の前の ん は n' と書きます。動詞に続く部分はつなげて書き（tabemashita）、助詞と「です」は離します。

## 長い単語

辞書の単語は短く、図書館は 図書 と 館 に分かれます。検索、単語数のカウント、辞書を引くときは、長い単語を指定してください。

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

長い単語では、名詞に付く接頭辞と接尾辞、そして最後に付く漢字一字の名詞（洗濯機、郵便局、日本語）をまとめます。敬称（さん）、複数を表す接尾辞（たち）、地名の後ろ（東京・都）、ていねいの「お」（お・茶）は分けたままです。そのほかの、名詞が二つ並んだ形（腕・時計）も分けたままです。どの組み合わせが一語なのかを示す情報が、このパッケージにはないからです。
