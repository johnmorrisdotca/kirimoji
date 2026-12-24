# Kirimoji 切り文字

[Demo](https://johnmorrisdotca.github.io/kirimoji/) · [Documentation / ドキュメント](https://johnmorrisdotca.github.io/kirimoji/docs/)

Split Japanese text into words (word segmentation) and get each word's reading, dictionary form (lemma) and part of
speech, plus furigana and Latin letters. A <!--f:download.m.short-->1.5 MB<!--/f--> download, no other packages, and nothing is sent anywhere. It is not
published yet.

日本語の語と読み。文章を語に分け、それぞれの読み、辞書の形、品詞を出します。ふりがなとローマ字も出せます。ダウンロードは<!--f:download.m.short-->1.5 MB<!--/f-->で、ほかのパッケージは要らず、文章はどこにも送りません。まだ公開していません。

![Graph: how large a download each package needs.](docs/images/size.svg)

## Install / インストール

```sh
npm install @johnmorrisdotca/kirimoji
```

## Quick start / すぐに試す

A model file holds the dictionary. Open it once; after that, calls run immediately, with nothing to await.

モデルは辞書です。一度開けば、そのあとの呼び出しはすぐに結果を返します。

```js
import { openModel, read, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);

split(model, "東京に行った").map((word) => word.surface); // ["東京", "に", "行っ", "た"]
read(model, "東京へ行きました。"); // とうきょうへいきました。
read(model, "東京へ行きました。", { script: "latin" }); // tōkyō e ikimashita.
rubyHtml(model, "食べる"); // <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べる
```

Each word has `surface`, `start`, `end`, `reading`, `base` (its dictionary form), `pos` and `known`. If you already have
the words of a text, give `read` or `furigana` the text and the words instead of the model and the text.

各語には `surface`（表記）、`start` と `end`（位置）、`reading`（読み）、`base`（辞書の形）、`pos`（品詞）、`known`（辞書にあるか）があります。すでに分けた語があるときは、`read` や `furigana` にモデルと文章の代わりに、文章と語を渡します。

## Short and long words / 短い語と長い語

The dictionary's words are short: 図書館 is 図書 and 館. Ask for long words for a search, a word count or a look-up.

辞書の語は短く、図書館は 図書 と 館 に分かれます。検索、単語の数え上げ、辞書引きには長い語を指定します。

```js
split(model, "図書館").map((word) => word.surface); // ["図書", "館"]
split(model, "図書館", { units: "long" }).map((word) => word.surface); // ["図書館"]
```

## How it compares / 比較

### Where others are better / ほかのパッケージが上の項目

All packages side by side, then an overall ranking, then each measure where another package beats Kirimoji.

まず全パッケージを並べ、次に総合順位、最後にほかのパッケージがKirimojiより良い項目を一つずつ示します。

<!-- bench:summary -->

★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Word segmentation (F1), readings and dictionary forms (the share of the corpus's words got right) are percentages, each the plain average over three test sets: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). “Whole sentences” is the percentage of Tatoeba test sentences whose whole reading is correct. The tables for each measure give the definitions. “Long text” is splitting speed and “first split” the time to load and split one sentence. — means the package gives no such thing, or was not measured. Intl.Segmenter is built into the browser and Node (it was measured in Node), so it has no download.

| Package | Rank | Word segmentation | Readings | Whole sentences | Dictionary forms | Long text, characters/s | First split, ms | Download |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 92.0 ★ | 90.5 ★ | 95.1 ★ | 80.7 ▾ | 1,033,428 ▾ | 29 ▾ | 1.51 MB ▾ |
| lindera (IPADIC) | 2 | 88.2 | 84.0 | 88.8 | 72.9 | 1,609,678 | 4 | 11.39 MB |
| lindera (UniDic) | 3 | 90.4 | 88.9 | 78.3 | 81.8 ★ | 733,814 | 4 | 47.23 MB |
| kuromoji | 4 | 87.8 | 84.0 | 87.3 | 72.9 | 880,579 | 74 | 17.86 MB |
| sudachi (mode C) | 5 | 90.9 | 89.4 | 75.2 | 81.8 ★ | 18,930 | 1,745 | 69.58 MB |
| budoux | — | 6.8 | — | — | — | 2,231,647 | 40 | 11 kB |
| tiny-segmenter | — | 82.6 | — | — | — | 753,624 | 1 ★ | 9 kB ★ |
| Intl.Segmenter | — | 78.8 | — | — | — | 7,917,016 ★ | 6 | 0 |

<!-- /bench:summary -->

<!-- bench:summary:ja -->

★は列の中でいちばん良い値、▾はKirimojiより良いパッケージがある値です。正確さは、人が手で印を付けた三つの公開の文章GSD（ウェブ）、PUD（ニュースとWikipedia）、KNBC（ブログ）の平均（％）です。文全体はTatoebaの未使用の文で、kuromojiはkuroshiroを通し、linderaとsudachiは語の読みをつなげて読みます。—はその機能がないか、測っていないことを示します。Intl.Segmenterはブラウザの一部なので、ダウンロードはありません。

| パッケージ | 順位 | 語の区切り | 読み | 文全体 | 辞書の形 | 長い文章（字/秒） | 最初の結果（ミリ秒） | ダウンロード |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 92.0 ★ | 90.5 ★ | 95.1 ★ | 80.7 ▾ | 1,033,428 ▾ | 29 ▾ | 1.51 MB ▾ |
| lindera (IPADIC) | 2 | 88.2 | 84.0 | 88.8 | 72.9 | 1,609,678 | 4 | 11.39 MB |
| lindera (UniDic) | 3 | 90.4 | 88.9 | 78.3 | 81.8 ★ | 733,814 | 4 | 47.23 MB |
| kuromoji | 4 | 87.8 | 84.0 | 87.3 | 72.9 | 880,579 | 74 | 17.86 MB |
| sudachi (mode C) | 5 | 90.9 | 89.4 | 75.2 | 81.8 ★ | 18,930 | 1,745 | 69.58 MB |
| budoux | — | 6.8 | — | — | — | 2,231,647 | 40 | 11 kB |
| tiny-segmenter | — | 82.6 | — | — | — | 753,624 | 1 ★ | 9 kB ★ |
| Intl.Segmenter | — | 78.8 | — | — | — | 7,917,016 ★ | 6 | 0 |

<!-- /bench:summary:ja -->

<!-- bench:ranking -->

Only the packages that give readings are ranked. For each measure in the summary, the best of them scores 1 and the others less: for accuracy, the lowest error rate (100 minus the figure) divided by the package's own; for speed, its speed divided by the highest; for first split and download, the smallest divided by its own. The overall score is the weighted geometric mean, with weights: word segmentation 3, readings 3, whole sentences 2, dictionary forms 2, download 2, long text 1, first split 1. This project chose the weights, so two more columns test that choice: the percentage of 10,000 random sets of weights (every mix equally likely) under which the package comes first, and its place when accuracy is scored as the package's figure divided by the best figure, which gives speed and download much more influence.

| Place | Package | Score | First under random weights, % | Place, second scoring |
| ---: | --- | ---: | ---: | ---: |
| **1** | kirimoji (m) | 0.83 | 74.0 | 1 |
| 2 | lindera (IPADIC) | 0.52 | 21.4 | 2 |
| 3 | lindera (UniDic) | 0.44 | 4.6 | 3 |
| 4 | kuromoji | 0.37 | 0.0 | 4 |
| 5 | sudachi (mode C) | 0.21 | 0.0 | 5 |

<!-- /bench:ranking -->

<!-- bench:ranking:ja -->

順位を付けるのは、読みを出すパッケージだけです。まとめの表の各列で、いちばん良い値を1とし、差が大きいほど小さくします。正確さは「最良の誤りの割合÷自分の誤りの割合」、速さは「自分の速さ÷最速」、最初の結果とダウンロードは「最良÷自分」です。得点はその加重幾何平均で、重みは語の区切り3、読み3、文全体2、辞書の形2、ダウンロード2、長い文章1、最初の結果1です。重みは判断で決めたものなので、どれだけ左右されるかを二つの列で示します。重みを無作為に選んだ1万回で一位になった割合と、正確さを「値÷最良の値」で点にした場合の順位（ダウンロードと速さの影響がずっと大きくなります）です。

| 順位 | パッケージ | 得点 | 無作為の重みで一位（％） | 単純な比の順位 |
| ---: | --- | ---: | ---: | ---: |
| **1** | kirimoji (m) | 0.83 | 74.0 | 1 |
| 2 | lindera (IPADIC) | 0.52 | 21.4 | 2 |
| 3 | lindera (UniDic) | 0.44 | 4.6 | 3 |
| 4 | kuromoji | 0.37 | 0.0 | 4 |
| 5 | sudachi (mode C) | 0.21 | 0.0 | 5 |

<!-- /bench:ranking:ja -->

<!-- bench:ahead -->

Every measure where another package does better than the 1.5 MB model, picked automatically from the results: the best such package and how many are ahead. The measures are defined under the tables below. A difference of a few tenths of a point on test sets this size is too small to show that either package is better. GSD is web pages, PUD news and Wikipedia, KNBC blogs.

| Measure | Best other package | Its figure | kirimoji (m) | Packages ahead |
| --- | --- | ---: | ---: | ---: |
| Word segmentation, numbers joined, GSD (%) | sudachi (mode C) | 99.0 | 98.4 | 2 |
| Readings, GSD (%) | sudachi (mode C) | 96.4 | 96.3 | 1 |
| Dictionary forms, GSD (%) | sudachi (mode C) | 99.1 | 97.5 | 2 |
| Names, GSD (%) | sudachi (mode C) | 94.2 | 93.9 | 1 |
| Words not in UniDic, GSD (%) | lindera (IPADIC) | 77.2 | 75.0 | 2 |
| Dictionary forms, PUD (%) | sudachi (mode C) | 99.5 | 98.6 | 2 |
| Words not in UniDic, PUD (%) | lindera (IPADIC) | 89.5 | 85.8 | 1 |
| Word segmentation, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 1 |
| Word segmentation, numbers joined, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 4 |
| Dictionary forms, KNBC (%) | sudachi (mode C) | 46.8 | 46.1 | 2 |
| Words not in UniDic, KNBC (%) | budoux | 23.7 | 3.2 | 5 |
| Speed, long text (characters/s) | Intl.Segmenter | 7,917,016 | 1,033,428 | 3 |
| Speed, short messages (characters/s) | Intl.Segmenter | 6,189,389 | 1,002,211 | 3 |
| First split (ms, lower is better) | tiny-segmenter | 1 | 29 | 4 |
| Download (bytes, lower is better) | tiny-segmenter | 8,897 | 1,506,123 | 2 |

<!-- /bench:ahead -->

<!-- bench:ahead:ja -->

このページの測定のうち、ほかのパッケージが1.5 MBのモデルより良い項目を、一項目一行で並べています。いちばん良いパッケージと、上にあるパッケージの数です。数字から自動で選んでいます。GSDはウェブ、PUDはニュースとWikipedia、KNBCはブログの文で、人が手で印を付けています。

| 項目 | いちばん良いパッケージ | その値 | kirimoji（m） | 上の数 |
| --- | --- | ---: | ---: | ---: |
| 語の区切り（数字まとめ）GSD（％） | sudachi (mode C) | 99.0 | 98.4 | 2 |
| 読み GSD（％） | sudachi (mode C) | 96.4 | 96.3 | 1 |
| 辞書の形 GSD（％） | sudachi (mode C) | 99.1 | 97.5 | 2 |
| 固有名詞 GSD（％） | sudachi (mode C) | 94.2 | 93.9 | 1 |
| UniDicにない語 GSD（％） | lindera (IPADIC) | 77.2 | 75.0 | 2 |
| 辞書の形 PUD（％） | sudachi (mode C) | 99.5 | 98.6 | 2 |
| UniDicにない語 PUD（％） | lindera (IPADIC) | 89.5 | 85.8 | 1 |
| 語の区切り KNBC（％） | sudachi (mode C) | 78.9 | 78.5 | 1 |
| 語の区切り（数字まとめ）KNBC（％） | sudachi (mode C) | 78.9 | 78.5 | 4 |
| 辞書の形 KNBC（％） | sudachi (mode C) | 46.8 | 46.1 | 2 |
| UniDicにない語 KNBC（％） | budoux | 23.7 | 3.2 | 5 |
| 速さ・長い文章（字/秒） | Intl.Segmenter | 7,917,016 | 1,033,428 | 3 |
| 速さ・短い文（字/秒） | Intl.Segmenter | 6,189,389 | 1,002,211 | 3 |
| 最初の結果（ミリ秒、小さいほうが良い） | tiny-segmenter | 1 | 29 | 4 |
| ダウンロード（バイト、小さいほうが良い） | tiny-segmenter | 8,897 | 1,506,123 | 2 |

<!-- /bench:ahead:ja -->

### Whole sentences / 文全体

Whole sentences read in hiragana, correct only when every kana is:

文全体をひらがなで読み、すべて正しいときだけ正解にした場合の、`kuromoji` を使う `kuroshiro` との比較です。

<!-- bench:sentences -->

A sentence counts only when its whole reading in hiragana matches; punctuation, symbols and spaces are ignored. The reference readings are Tatoeba's, checked by a Tatoeba member; one sentence in eight was taken. The test set (6,757 sentences) was not used to choose any reading rule, though its sentences are among the text counted to choose the words in the models. The development set (6,779) was used while building the package. kuromoji is used through kuroshiro; lindera and sudachi are read by joining their words' readings, leaving a word without one as written. Kirimoji has rules for numbers written in digits and these packages as used here do not, so compare the columns without digits too. In percent.

| Package | Rank | Test, without digits | Test, all | Development, without digits | Development, all |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 95.5 | 95.1 | 95.6 | 95.3 |
| lindera (IPADIC) | 2 | 92.0 | 88.8 | — | — |
| lindera (UniDic) | 3 | 80.7 | 78.3 | — | — |
| kuroshiro | 4 | 92.0 | 87.3 | 91.2 | 87.0 |
| sudachi (mode C) | 5 | 78.8 | 75.2 | — | — |

<!-- /bench:sentences -->

<!-- bench:sentences:ja -->

文全体のひらがなの読みがすべて正しいときだけ正解とします。Tatoebaの会員が確認した読みがある文で、開発中に見なかった6,757文と、開発に使った6,779文です（％）。

| パッケージ | 順位 | 未使用（数字なし） | 未使用（全部） | 開発用（数字なし） | 開発用（全部） |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 95.5 | 95.1 | 95.6 | 95.3 |
| lindera (IPADIC) | 2 | 92.0 | 88.8 | — | — |
| lindera (UniDic) | 3 | 80.7 | 78.3 | — | — |
| kuroshiro | 4 | 92.0 | 87.3 | 91.2 | 87.0 |
| sudachi (mode C) | 5 | 78.8 | 75.2 | — | — |

<!-- /bench:sentences:ja -->

[Every table / すべての表](docs/guides/comparison.md)

## Guides / ガイド

| English | 日本語 |
| --- | --- |
| [Overview](docs/guides/overview.md) | [概要](docs/guides/ja/overview.md) |
| [Getting started](docs/guides/getting-started.md) | [使い始める](docs/guides/ja/getting-started.md) |
| [How a sentence is split](docs/guides/how-it-works.md) | [文の分け方](docs/guides/ja/how-it-works.md) |
| [Readings and furigana](docs/guides/readings.md) | [読みとふりがな](docs/guides/ja/readings.md) |
| [In a web page](docs/guides/in-a-web-page.md) | [ウェブページで使う](docs/guides/ja/in-a-web-page.md) |
| [How it compares](docs/guides/comparison.md) | [比較](docs/guides/ja/comparison.md) |
| [Moving from kuromoji](docs/guides/from-kuromoji.md) | [kuromojiからの移行](docs/guides/ja/from-kuromoji.md) |
| [Moving from kuroshiro](docs/guides/from-kuroshiro.md) | [kuroshiroからの移行](docs/guides/ja/from-kuroshiro.md) |
| [Limits](docs/guides/notes-and-limits.md) | [できないこと](docs/guides/ja/notes-and-limits.md) |
| [Troubleshooting](docs/guides/troubleshooting.md) | [困ったとき](docs/guides/ja/troubleshooting.md) |

## The name / 名前

*Kirimoji* (切り文字) is Japanese for cut letters, the cut-out letters of shop signs; here a text is cut into its words.
The name honours `kuromoji`, which most JavaScript programs use for this; the two have no connection, and none of its
code or data is used.

切り文字（きりもじ）は、看板などに使う、切り抜いた文字のことです。ここでは文章を語に切り分けます。この名前は、JavaScriptで広く使われている `kuromoji` に敬意を表したものです。両者に関係はなく、`kuromoji` のコードもデータも使っていません。

## Licence and credits / ライセンスとクレジット

The code is MIT. A model holds words and costs from UniDic-mecab 2.1.2 (BSD), and its notice travels with it:
[NOTICE.md](NOTICE.md).

コードはMITです。モデルの語とコストはUniDic-mecab 2.1.2（BSD）のもので、その表示を一緒に配布します。[NOTICE.md](NOTICE.md) を見てください。
