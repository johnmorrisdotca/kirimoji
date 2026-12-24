---
title: "使い始める"
section: tutorial
order: 2
description: "インストールして、モデルを開き、文を分けて読みます。"
---

## インストール

このパッケージは、まだnpmにありません。公開したら、次のコマンドでインストールできます。

```sh
npm install @johnmorrisdotca/kirimoji
```

## 最初の例

辞書はモデルファイルに入っています。ほかのモジュールと同じようにインポートして、一度だけ開きます。そのあとの呼び出しは、待たずに結果を返します。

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

`openModel` には、モデルのモジュールが持つテキストか、`.bin.gz` ファイルのバイト列を渡します。展開した `.bin` ファイルのバイト列がすでにあるなら、`readModel` で待たずに読み込めます。

## 単語が持つ情報

| 項目 | 意味 |
| --- | --- |
| `surface` | 文章に書かれているとおりの単語です。 |
| `start`、`end` | 単語の位置です。`text.slice(start, end)` が `surface` になります。 |
| `reading` | カタカナの読みです。記号、アルファベット、辞書になくて読めない単語では空です。 |
| `base` | 辞書形（活用する前の形）です。行っ なら 行く です。 |
| `pos` | 品詞です。名前はUniDic辞書のものです。`posName(pos)` で英語の名前（noun、particle、verbなど）になります。 |
| `known` | 辞書にない単語（未知語）では `false` です。 |

## モデルの選び方

| モデル | 単語の数 | コードを含むダウンロード | 使う場面 |
| --- | ---: | ---: | --- |
| `models/m` | <!--f:words.m-->214,000<!--/f--> | <!--f:download.m-->1.51 MB<!--/f--> | ふつうはこれです。 |
| `models/m1` | <!--f:words.m1-->150,000<!--/f--> | <!--f:download.m1-->1.14 MB<!--/f--> | めずらしい単語や名前より、ダウンロードの小ささを優先するとき。 |
| `models/s` | <!--f:words.s-->30,000<!--/f--> | <!--f:download.s-->241 kB<!--/f--> | とても小さいダウンロードが必要で、誤りがずっと増えてもよいとき。[比較](comparison.md)を見てください。 |
