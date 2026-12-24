---
title: "使い始める"
section: tutorial
order: 2
description: "インストールして、モデルを開き、文を分けて読みます。"
---

`openModel` はどの形のモデルも受け付けます。展開した `.bin` ファイルのバイト列がすでにあるなら、`readModel` で待たずに読み込めます。

## インストール

このパッケージは、まだnpmにありません。公開後は次の一行です。

```sh
npm install @johnmorrisdotca/kirimoji
```

## 最初の例

モデルは辞書です。ほかのモジュールと同じように読み込み、一度開きます。そのあとの呼び出しは、すぐに結果を返します。

```js
import { openModel, read, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);

for (const word of split(model, "東京に行った")) console.log(word.surface, word.reading, word.base);
console.log(read(model, "東京に行った", { script: "hiragana" }));
console.log(read(model, "東京に行った", { script: "latin" }));
//> 東京 トウキョウ 東京
//> に ニ に
//> 行っ イッ 行く
//> た タ た
//> とうきょうにいった
//> tōkyō ni itta
```

## 語が持つ情報

| 項目 | 意味 |
| --- | --- |
| `surface` | 文章に書かれているとおりの語です。 |
| `start`、`end` | 語の位置です。`text.slice(start, end)` が `surface` になります。 |
| `reading` | カタカナの読みです。記号、ローマ字、辞書になくて読めない語では空です。 |
| `base` | 辞書の形です。行っ は 行く になります。 |
| `pos` | 品詞です。名前はUniDic辞書のものです。`posName(pos)` で英語の名前（noun、particle、verbなど）になります。 |
| `known` | 辞書にない語では `false` です。 |

## モデルの選び方

| モデル | 語の数 | コードを含むダウンロード | 使う場面 |
| --- | ---: | ---: | --- |
| `models/m` | <!--f:words.m-->214,000<!--/f--> | <!--f:download.m-->1.51 MB<!--/f--> | ふつうはこれです。 |
| `models/m1` | <!--f:words.m1-->150,000<!--/f--> | <!--f:download.m1-->1.13 MB<!--/f--> | めずらしい語や名前より、ダウンロードの小ささが大事なとき。 |
| `models/s` | <!--f:words.s-->30,000<!--/f--> | <!--f:download.s-->240 kB<!--/f--> | とても小さく、大まかに分けるとき。[比較](comparison.md)を見てください。 |
