# Kirimoji 切り文字

[Demo](https://johnmorrisdotca.github.io/kirimoji/) · [Documentation / ドキュメント](https://johnmorrisdotca.github.io/kirimoji/docs/)

Japanese words and readings: split a text into words, and get the reading, dictionary form and part of speech of each,
with furigana and Latin letters. A 1.5 MB download, no other packages, and nothing is sent anywhere. It is not
published yet.

日本語の語と読み。文章を語に分け、それぞれの読み、辞書の形、品詞を出します。ふりがなとローマ字も出せます。ダウンロードは1.5 MBで、ほかのパッケージは要らず、文章はどこにも送りません。まだ公開していません。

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
read(model, "東京へ行きました。", "hiragana"); // とうきょうへいきました。
read(model, "東京へ行きました。", "latin"); // tōkyō e ikimashita.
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

Whole sentences read in hiragana, right only when every kana is, beside `kuroshiro` on `kuromoji`:

文全体をひらがなで読み、すべて正しいときだけ正解にした場合の、`kuromoji` を使う `kuroshiro` との比較です。

<!-- bench:sentences -->

A sentence counts only when its whole reading in hiragana is right. Tatoeba's sentences with readings checked by a member: 6,757 not looked at while working, 6,779 used while working. In percent.

| Package | Unseen, without figures | Unseen, all | Working, without figures | Working, all |
| --- | ---: | ---: | ---: | ---: |
| kuroshiro | 92.0 | 87.3 | 91.2 | 87.0 |
| **Kirimoji (m)** | 95.5 | 95.1 | 95.7 | 95.4 |

<!-- /bench:sentences -->

<!-- bench:sentences:ja -->

文全体のひらがなの読みがすべて正しいときだけ正解とします。Tatoebaの会員が確認した読みがある文で、開発中に見なかった6,757文と、開発に使った6,779文です（％）。

| パッケージ | 未使用（数字なし） | 未使用（全部） | 開発用（数字なし） | 開発用（全部） |
| --- | ---: | ---: | ---: | ---: |
| kuroshiro | 92.0 | 87.3 | 91.2 | 87.0 |
| **Kirimoji (m)** | 95.5 | 95.1 | 95.7 | 95.4 |

<!-- /bench:sentences:ja -->

Where other packages are better, found from all the figures:

すべての数字から見つけた、ほかのパッケージが上の項目です。

<!-- bench:ahead -->

Every measure on these pages where another package does better than the 1.5 MB model, found from the figures.

| Measure | Package | Its figure | Kirimoji (m) |
| --- | --- | ---: | ---: |
| Word borders, figures joined, GSD (%) | sudachi (mode C) | 99.0 | 98.2 |
| Word borders, figures joined, GSD (%) | lindera (UniDic) | 98.5 | 98.2 |
| Readings, GSD (%) | sudachi (mode C) | 96.4 | 96.3 |
| Dictionary forms, GSD (%) | sudachi (mode C) | 99.1 | 97.7 |
| Dictionary forms, GSD (%) | lindera (UniDic) | 99.1 | 97.7 |
| Names, GSD (%) | sudachi (mode C) | 94.2 | 92.7 |
| Words not in UniDic, GSD (%) | kuromoji | 75.7 | 66.9 |
| Words not in UniDic, GSD (%) | lindera (IPADIC) | 77.2 | 66.9 |
| Word borders, figures joined, PUD (%) | sudachi (mode C) | 98.8 | 98.7 |
| Dictionary forms, PUD (%) | sudachi (mode C) | 99.5 | 98.6 |
| Dictionary forms, PUD (%) | lindera (UniDic) | 99.5 | 98.6 |
| Words not in UniDic, PUD (%) | lindera (IPADIC) | 89.5 | 80.1 |
| Word borders, figures joined, KNBC (%) | lindera (UniDic) | 78.8 | 78.4 |
| Word borders, figures joined, KNBC (%) | kuromoji | 78.6 | 78.4 |
| Word borders, figures joined, KNBC (%) | lindera (IPADIC) | 78.6 | 78.4 |
| Dictionary forms, KNBC (%) | lindera (UniDic) | 46.8 | 46.1 |
| Words not in UniDic, KNBC (%) | kuromoji | 17.4 | 2.6 |
| Words not in UniDic, KNBC (%) | lindera (IPADIC) | 17.4 | 2.6 |
| Words not in UniDic, KNBC (%) | budoux | 23.7 | 2.6 |
| Words not in UniDic, KNBC (%) | tiny-segmenter | 10.8 | 2.6 |
| Words not in UniDic, KNBC (%) | Intl.Segmenter | 19.8 | 2.6 |
| Speed, long text (characters/s) | Intl.Segmenter | 8,056,153 | 1,157,591 |
| Speed, long text (characters/s) | lindera (IPADIC) | 1,603,902 | 1,157,591 |
| Speed, short messages (characters/s) | Intl.Segmenter | 5,885,706 | 1,057,669 |
| Speed, short messages (characters/s) | lindera (IPADIC) | 1,295,007 | 1,057,669 |
| First result (ms, lower is better) | Intl.Segmenter | 6 | 27 |
| First result (ms, lower is better) | lindera (IPADIC) | 4 | 27 |
| First result (ms, lower is better) | lindera (UniDic) | 4 | 27 |
| Download (bytes, lower is better) | tiny-segmenter | 8,897 | 1,500,423 |
| Download (bytes, lower is better) | budoux | 11,202 | 1,500,423 |

<!-- /bench:ahead -->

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
