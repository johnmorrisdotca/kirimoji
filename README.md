# Kirimoji 切り文字

[Demo](https://johnmorrisdotca.github.io/kirimoji/) · [Documentation / ドキュメント](https://johnmorrisdotca.github.io/kirimoji/docs/)

Japanese words and readings: split a text into words, and get the reading, dictionary form and part of speech of each,
with furigana and Latin letters. A <!--f:download.m.short-->1.5 MB<!--/f--> download, no other packages, and nothing is sent anywhere. It is not
published yet.

日本語の語と読み。文章を語に分け、それぞれの読み、辞書の形、品詞を出します。ふりがなとローマ字も出せます。ダウンロードは<!--f:download.m.short-->1.5 MB<!--/f-->で、ほかのパッケージは要らず、文章はどこにも送りません。まだ公開していません。

![Graph: how large a download each package needs.](docs/images/size.svg)

## Install / インストール

```sh
npm install @johnmorrisdotca/kirimoji
```

## Quick start / すぐに試す

A model is the dictionary. Open it once; after that every call answers at once.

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

Every package side by side, then an overall ranking, then each measure where another package beats Kirimoji.

まず全パッケージを並べ、次に総合順位、最後にほかのパッケージがKirimojiより良い項目を一つずつ示します。

<!-- bench:summary -->

★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Accuracy is in percent, averaged over three public texts marked by hand: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). Whole sentences are Tatoeba's unseen ones; kuromoji reads them through kuroshiro, and lindera and sudachi by joining the readings of their words. — means the package gives no such thing, or was not measured. Intl.Segmenter is part of the browser, so it downloads nothing.

| Package | Rank | Word borders | Readings | Whole sentences | Dictionary forms | Long text, characters/s | First result, ms | Download |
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

Only the packages that give readings are ranked. In each column of the summary, a package gets 1 for the best figure and less the further it is behind: for accuracy, the best one's share of mistakes divided by its own; for speed, its speed divided by the best; for first result and download, the best divided by its own. The score is the geometric mean of those, with weights: word borders 3, readings 3, whole sentences 2, dictionary forms 2, download 2, long text 1, first result 1. The weights are a judgement, so two more columns show how much depends on it: how often each package comes first when the weights are drawn at random (10,000 draws), and its place if accuracy is scored as figure divided by best figure, which lets download and speed count for far more.

| Place | Package | Score | First with random weights, % | Place, simple ratios |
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

One row for every measure on these pages where another package does better than the 1.5 MB model, found from the figures: the best such package, and how many are ahead. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand.

| Measure | Best other package | Its figure | kirimoji (m) | Packages ahead |
| --- | --- | ---: | ---: | ---: |
| Word borders, digits joined, GSD (%) | sudachi (mode C) | 99.0 | 98.4 | 2 |
| Readings, GSD (%) | sudachi (mode C) | 96.4 | 96.3 | 1 |
| Dictionary forms, GSD (%) | sudachi (mode C) | 99.1 | 97.5 | 2 |
| Names, GSD (%) | sudachi (mode C) | 94.2 | 93.9 | 1 |
| Words not in UniDic, GSD (%) | lindera (IPADIC) | 77.2 | 75.0 | 2 |
| Dictionary forms, PUD (%) | sudachi (mode C) | 99.5 | 98.6 | 2 |
| Words not in UniDic, PUD (%) | lindera (IPADIC) | 89.5 | 85.8 | 1 |
| Word borders, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 1 |
| Word borders, digits joined, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 4 |
| Dictionary forms, KNBC (%) | sudachi (mode C) | 46.8 | 46.1 | 2 |
| Words not in UniDic, KNBC (%) | budoux | 23.7 | 3.2 | 5 |
| Speed, long text (characters/s) | Intl.Segmenter | 7,917,016 | 1,033,428 | 3 |
| Speed, short messages (characters/s) | Intl.Segmenter | 6,189,389 | 1,002,211 | 3 |
| First result (ms, lower is better) | tiny-segmenter | 1 | 29 | 4 |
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

Whole sentences read in hiragana, right only when every kana is, beside `kuroshiro` on `kuromoji`:

文全体をひらがなで読み、すべて正しいときだけ正解にした場合の、`kuromoji` を使う `kuroshiro` との比較です。

<!-- bench:sentences -->

A sentence counts only when its whole reading in hiragana is right. Tatoeba's sentences with readings checked by a member: 6,757 not looked at while working, 6,779 used while working. In percent.

| Package | Rank | Unseen, without digits | Unseen, all | Working, without digits | Working, all |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 95.5 | 95.1 | 95.6 | 95.3 |
| kuroshiro | 4 | 92.0 | 87.3 | 91.2 | 87.0 |

<!-- /bench:sentences -->

<!-- bench:sentences:ja -->

文全体のひらがなの読みがすべて正しいときだけ正解とします。Tatoebaの会員が確認した読みがある文で、開発中に見なかった6,757文と、開発に使った6,779文です（％）。

| パッケージ | 順位 | 未使用（数字なし） | 未使用（全部） | 開発用（数字なし） | 開発用（全部） |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 95.5 | 95.1 | 95.6 | 95.3 |
| kuroshiro | 4 | 92.0 | 87.3 | 91.2 | 87.0 |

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
