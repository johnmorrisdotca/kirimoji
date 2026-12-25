# Kirimoji 切り文字

[Demo](https://johnmorrisdotca.github.io/kirimoji/) · [Documentation / ドキュメント](https://johnmorrisdotca.github.io/kirimoji/docs/)

Split Japanese text into words (word segmentation) and get each word's reading, dictionary form (lemma) and part of
speech, plus furigana and Latin letters. A <!--f:download.m.short-->1.5 MB<!--/f--> download, no other packages, and nothing is sent anywhere.

日本語の文章を単語に分け（分かち書き）、単語ごとの読み、辞書形（活用する前の形）、品詞を調べます。このような処理は形態素解析と呼ばれます。ふりがなとローマ字も出せます。ダウンロードは<!--f:download.m.short-->1.5 MB<!--/f-->です。ほかのパッケージは要りません。文章はどこにも送りません。

<!-- bench:glance -->

| Package / パッケージ | Download / ダウンロード | Memory, MB / メモリ（MB） | Word segmentation (F1), % / 単語の区切り（F1、％） | Sentences read without a mistake, % / 読みがすべて正しい文（％） |
| --- | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | **1.51 MB** | **63** | **92.0** | **95.3** |
| lindera (IPADIC) | 11.39 MB | 55 | 88.2 | 88.8 |
| lindera (UniDic) | 47.23 MB | 152 | 90.4 | 78.3 |
| kuromoji | 17.86 MB | 323 | 87.8 | 87.3 |
| sudachi (mode C) | 69.58 MB | 638 | 90.9 | 75.2 |

<!-- /bench:glance -->

The sentences are everyday ones from Tatoeba. [Every measure, with those where another package is better](#how-it-compares--比較).

文はTatoebaの日常的な文です。[ほかのパッケージのほうが良い項目も含めた、すべての比較](#how-it-compares--比較)もご覧ください。

## Install / インストール

```sh
npm install @johnmorrisdotca/kirimoji
```

## Quick start / すぐに試す

A model file holds the dictionary. Open it once; after that, calls run immediately, with nothing to await.

辞書はモデルファイルに入っています。一度開けば、そのあとの呼び出しは待たずに結果を返します。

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

単語には `surface`（表記）、`start` と `end`（位置）、`reading`（読み）、`base`（辞書形）、`pos`（品詞）、`known`（辞書にあるか）があります。文章を分けた結果がすでにあるときは、`read` や `furigana` には、モデルと文章ではなく、文章と単語を渡します。

## Rust, Python and C++ / Rust、Python、C++

The same words, readings and furigana from the same models. [What each language has](docs/guides/other-languages.md).

同じモデルを使い、単語、読み、ふりがなは同じ結果になります。[言語ごとにできること](docs/guides/ja/other-languages.md)。

| Language / 言語 | Install / インストール |
| --- | --- |
| [Rust](rust/README.md) | `cargo add kirimoji` |
| [Python](python/README.md) | `pip install kirimoji` |
| [C++ / C](cpp/README.md) | CMake |

```python
import kirimoji
kirimoji.read("東京へ行きました。")  # 'とうきょうへいきました。'
```

## Short and long words / 短い単語と長い単語

The dictionary's words are short: 図書館 is 図書 and 館. Ask for long words for a search, a word count or a look-up.

辞書の単語は短く、図書館は 図書 と 館 に分かれます。検索、単語数のカウント、辞書を引くときは、長い単語を指定してください。

```js
split(model, "図書館").map((word) => word.surface); // ["図書", "館"]
split(model, "図書館", { units: "long" }).map((word) => word.surface); // ["図書館"]
```

## How it compares / 比較

### Summary of all packages / 全パッケージのまとめ

All packages side by side, then an overall ranking, then each measure where another package beats Kirimoji.

まず全パッケージをまとめて比べ、次に総合順位、最後にほかのパッケージがKirimojiを上回る項目を一つずつ示します。

<!-- bench:summary -->

★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Word segmentation (F1), readings and dictionary forms (the share of the corpus's words got right) are percentages, each the plain average over three test sets: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). “Whole sentences” is the percentage of Tatoeba test sentences whose whole reading is correct. The [tables for each measure](docs/guides/comparison.md) give the definitions. “Long text” is splitting speed and “first split” the time to load and split one sentence. — means the package gives no such thing, or was not measured. Intl.Segmenter is built into the browser and Node (it was measured in Node), so it has no download. “Memory” is what a package adds to a process by loading and splitting 100,000 characters, private memory and file pages together (Node 26 on Linux, arm64, in Docker; the middle of 3 runs); sudachi was given only 5,000, as it does not finish 100,000 in reasonable time. Private memory belongs to the process alone. File pages are parts of files read from disk, such as a dictionary; the system can drop them, and several processes can share them.

| Package | Rank | Word segmentation | Readings | Whole sentences | Dictionary forms | Long text, characters/s | First split, ms | Download | Memory, MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 92.0 ★ | 90.7 ★ | 95.3 ★ | 80.7 ▾ | 1,080,518 ▾ | 29 ▾ | 1.51 MB ▾ | 63 ▾ |
| lindera (IPADIC) | 2 | 88.2 | 84.0 | 88.8 | 72.9 | 1,626,829 | 4 | 11.39 MB | 55 |
| lindera (UniDic) | 3 | 90.4 | 88.9 | 78.3 | 81.8 ★ | 726,522 | 4 | 47.23 MB | 152 |
| kuromoji | 4 | 87.8 | 84.0 | 87.3 | 72.9 | 875,708 | 76 | 17.86 MB | 323 |
| sudachi (mode C) | 5 | 90.9 | 89.4 | 75.2 | 81.8 ★ | 19,017 | 1,695 | 69.58 MB | 638 |
| budoux | — | 6.8 | — | — | — | 2,187,282 | 40 | 11 kB | 45 |
| tiny-segmenter | — | 82.6 | — | — | — | 752,562 | 1 ★ | 9 kB ★ | 15 ★ |
| Intl.Segmenter | — | 78.8 | — | — | — | 7,527,092 ★ | 6 | 0 | 18 |

<!-- /bench:summary -->

<!-- bench:summary:ja -->

★は列の中でいちばん良い値です。▾は、Kirimojiの値のうち、ほかのパッケージに負けているものです。単語の区切り（F1）、読み、辞書形（コーパスの単語を正しく出せた割合）は％で、三つのテスト用データ、GSD（ウェブの文章）、PUD（ニュースとWikipedia）、KNBC（ブログ）の単純な平均です。「文全体」は、Tatoebaのテスト用の文のうち、全体の読みが正しい割合です。それぞれの定義は、[項目ごとの表](docs/guides/ja/comparison.md)にあります。「長い文章」は分割の速さ、「初回の分割」はパッケージを読み込んで一文を分けるまでの時間です。—は、その機能がないか、測っていないことを示します。Intl.SegmenterはブラウザーとNodeに組み込まれているので（Nodeで測りました）、ダウンロードはありません。「メモリ」は、パッケージを読み込んで10万文字を分けたときに、プロセスで増えるメモリです。専有メモリとファイルのページを合わせた値です（Docker上のLinux（arm64）でNode 26を使い、3回測った真ん中の値）。sudachiは10万文字だと現実的な時間で終わらないので、5,000文字で測りました。専有メモリは、そのプロセスだけが使うメモリです。ファイルのページは、辞書などのファイルをディスクから読み込んだ部分です。システムが必要に応じて解放でき、複数のプロセスで共有できます。

| パッケージ | 順位 | 単語の区切り | 読み | 文全体 | 辞書形 | 長い文章（文字/秒） | 初回の分割（ミリ秒） | ダウンロード | メモリ（MB） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 92.0 ★ | 90.7 ★ | 95.3 ★ | 80.7 ▾ | 1,080,518 ▾ | 29 ▾ | 1.51 MB ▾ | 63 ▾ |
| lindera (IPADIC) | 2 | 88.2 | 84.0 | 88.8 | 72.9 | 1,626,829 | 4 | 11.39 MB | 55 |
| lindera (UniDic) | 3 | 90.4 | 88.9 | 78.3 | 81.8 ★ | 726,522 | 4 | 47.23 MB | 152 |
| kuromoji | 4 | 87.8 | 84.0 | 87.3 | 72.9 | 875,708 | 76 | 17.86 MB | 323 |
| sudachi（モードC） | 5 | 90.9 | 89.4 | 75.2 | 81.8 ★ | 19,017 | 1,695 | 69.58 MB | 638 |
| budoux | — | 6.8 | — | — | — | 2,187,282 | 40 | 11 kB | 45 |
| tiny-segmenter | — | 82.6 | — | — | — | 752,562 | 1 ★ | 9 kB ★ | 15 ★ |
| Intl.Segmenter | — | 78.8 | — | — | — | 7,527,092 ★ | 6 | 0 | 18 |

<!-- /bench:summary:ja -->

### Overall ranking / 総合順位

<!-- bench:ranking -->

Only the packages that give readings are ranked. For each measure in the summary, the best of them scores 1 and the others less: for accuracy, the lowest error rate (100 minus the figure) divided by the package's own; for speed, its speed divided by the highest; for first split, download and memory, the smallest divided by its own. The overall score is the weighted geometric mean, with weights: word segmentation 3, readings 3, whole sentences 2, dictionary forms 2, download 2, memory 2, long text 1, first split 1. Memory is the total, private memory and file pages together, as that is all the memory a package makes the computer use, however it loads its dictionary; it is scored by the same rule as download size, with the same weight. This project chose the weights, so two more columns test that choice: the percentage of 10,000 random sets of weights (every mix equally likely) under which the package comes first, and its place when accuracy is scored as the package's figure divided by the best figure, which gives speed and download much more influence. If only private memory is counted, kirimoji (m) comes first by the main score (0.60; lindera (IPADIC) 0.56), lindera (IPADIC) comes first under the most random weights (56.7%), and lindera (IPADIC) is first under the second scoring.

| Place | Package | Score | First under random weights, % | Place, second scoring |
| ---: | --- | ---: | ---: | ---: |
| **1** | kirimoji (m) | 0.84 | 73.3 | 1 |
| 2 | lindera (IPADIC) | 0.56 | 25.5 | 2 |
| 3 | lindera (UniDic) | 0.42 | 1.2 | 3 |
| 4 | kuromoji | 0.33 | 0.0 | 4 |
| 5 | sudachi (mode C) | 0.18 | 0.0 | 5 |

<!-- /bench:ranking -->

<!-- bench:ranking:ja -->

順位を付けるのは、読みを出すパッケージだけです。まとめの表の項目ごとに、その中でいちばん良いパッケージを1点とし、ほかは1より小さくします。正確さは「いちばん低い誤り率（100から値を引いたもの）÷そのパッケージの誤り率」です。速さは「そのパッケージの速さ÷いちばん速い値」、初回の分割、ダウンロード、メモリは「いちばん小さい値÷そのパッケージの値」です。スコアは、これらの重み付き幾何平均です。重みは、単語の区切り3、読み3、文全体2、辞書形2、ダウンロード2、メモリ2、長い文章1、初回の分割1です。メモリは、専有メモリとファイルのページの合計です。辞書の読み込み方がどうであっても、パッケージのためにコンピューターが使うメモリは、この合計だからです。採点のしかたと重みは、ダウンロードと同じです。重みはこのプロジェクトが決めたので、二つの列でその選び方を確かめます。一つは、ランダムに選んだ1万通りの重み（どの配分も同じ確率）で1位になった割合です。もう一つは、正確さを「そのパッケージの値÷いちばん良い値」で採点した場合の順位です。こちらは、速さとダウンロードの影響がずっと大きくなります。専有メモリだけを数えた場合、基本の採点ではkirimoji (m)が1位です（0.60。lindera (IPADIC)は0.56）。ランダムな重みでは、lindera (IPADIC)が1位になる割合がいちばん高くなります（56.7％）。別の採点では、lindera (IPADIC)が1位です。

| 順位 | パッケージ | スコア | ランダムな重みで1位（％） | 別の採点での順位 |
| ---: | --- | ---: | ---: | ---: |
| **1** | kirimoji (m) | 0.84 | 73.3 | 1 |
| 2 | lindera (IPADIC) | 0.56 | 25.5 | 2 |
| 3 | lindera (UniDic) | 0.42 | 1.2 | 3 |
| 4 | kuromoji | 0.33 | 0.0 | 4 |
| 5 | sudachi（モードC） | 0.18 | 0.0 | 5 |

<!-- /bench:ranking:ja -->

### Where others are better / ほかのパッケージが上回る項目

<!-- bench:ahead -->

Every measure where another package does better than the 1.5 MB model, picked automatically from the results: the best such package and how many are ahead. The measures are defined under [the tables for each measure](docs/guides/comparison.md). A difference of a few tenths of a point on test sets this size is too small to show that either package is better. GSD is web pages, PUD news and Wikipedia, KNBC blogs.

| Measure | Best other package | Its figure | kirimoji (m) | Packages ahead |
| --- | --- | ---: | ---: | ---: |
| Word segmentation, numbers joined, GSD (%) | sudachi (mode C) | 99.0 | 98.4 | 2 |
| Dictionary forms, GSD (%) | sudachi (mode C) | 99.1 | 97.5 | 2 |
| Names, GSD (%) | sudachi (mode C) | 94.2 | 93.9 | 1 |
| Words not in UniDic, GSD (%) | lindera (IPADIC) | 77.2 | 75.0 | 2 |
| Dictionary forms, PUD (%) | sudachi (mode C) | 99.5 | 98.6 | 2 |
| Words not in UniDic, PUD (%) | lindera (IPADIC) | 89.5 | 85.8 | 1 |
| Word segmentation, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 1 |
| Word segmentation, numbers joined, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 4 |
| Dictionary forms, KNBC (%) | sudachi (mode C) | 46.8 | 46.1 | 2 |
| Words not in UniDic, KNBC (%) | budoux | 23.7 | 3.2 | 5 |
| Speed, long text (characters/s) | Intl.Segmenter | 7,527,092 | 1,080,518 | 3 |
| Speed, short messages (characters/s) | Intl.Segmenter | 6,126,805 | 1,008,200 | 3 |
| First split (ms, lower is better) | tiny-segmenter | 1 | 29 | 4 |
| Memory (MB, lower is better) | tiny-segmenter | 15 | 63 | 4 |
| Private memory (MB, lower is better) | lindera (IPADIC) | 3 | 54 | 5 |
| Download (bytes, lower is better) | tiny-segmenter | 8,897 | 1,513,615 | 2 |

<!-- /bench:ahead -->

<!-- bench:ahead:ja -->

1.5 MBのモデルよりほかのパッケージが良い項目を、数字から自動で選んで、すべて並べています。項目ごとに、いちばん良いほかのパッケージと、上回るパッケージの数を示します。項目の定義は、[各表の説明](docs/guides/ja/comparison.md)にあります。このくらいの大きさのテスト用データでは、コンマ数ポイントの差から、どちらが良いとは言えません。GSDはウェブの文章、PUDはニュースとWikipedia、KNBCはブログです。

| 項目 | いちばん良いほかのパッケージ | その値 | kirimoji (m) | 上回る数 |
| --- | --- | ---: | ---: | ---: |
| 単語の区切り（数字まとめ）GSD（％） | sudachi（モードC） | 99.0 | 98.4 | 2 |
| 辞書形 GSD（％） | sudachi（モードC） | 99.1 | 97.5 | 2 |
| 固有名詞 GSD（％） | sudachi（モードC） | 94.2 | 93.9 | 1 |
| UniDicにない単語 GSD（％） | lindera (IPADIC) | 77.2 | 75.0 | 2 |
| 辞書形 PUD（％） | sudachi（モードC） | 99.5 | 98.6 | 2 |
| UniDicにない単語 PUD（％） | lindera (IPADIC) | 89.5 | 85.8 | 1 |
| 単語の区切り KNBC（％） | sudachi（モードC） | 78.9 | 78.5 | 1 |
| 単語の区切り（数字まとめ）KNBC（％） | sudachi（モードC） | 78.9 | 78.5 | 4 |
| 辞書形 KNBC（％） | sudachi（モードC） | 46.8 | 46.1 | 2 |
| UniDicにない単語 KNBC（％） | budoux | 23.7 | 3.2 | 5 |
| 速さ：長い文章（文字/秒） | Intl.Segmenter | 7,527,092 | 1,080,518 | 3 |
| 速さ：短い文（文字/秒） | Intl.Segmenter | 6,126,805 | 1,008,200 | 3 |
| 初回の分割（ミリ秒、小さいほど良い） | tiny-segmenter | 1 | 29 | 4 |
| メモリ（MB、小さいほど良い） | tiny-segmenter | 15 | 63 | 4 |
| 専有メモリ（MB、小さいほど良い） | lindera (IPADIC) | 3 | 54 | 5 |
| ダウンロード（バイト、小さいほど良い） | tiny-segmenter | 8,897 | 1,513,615 | 2 |

<!-- /bench:ahead:ja -->

### Whole sentences / 文全体

Whole sentences read in hiragana, correct only when every kana is:

文全体をひらがなで読み、すべてのかなが正しいときだけ正解とします。

<!-- bench:sentences -->

A sentence counts only when its whole reading in hiragana matches; punctuation, symbols and spaces are ignored. The reference readings are Tatoeba's, checked by a Tatoeba member; one sentence in eight was taken. The test set (6,757 sentences) was not used to choose any reading rule, though its sentences are among the text counted to choose the words in the models. The development set (6,779) was used while building the package. kuromoji is used through kuroshiro; lindera and sudachi are read by joining their words' readings, leaving a word without one as written. Kirimoji has rules for numbers written in digits and these packages as used here do not, so compare the columns without digits too. In percent.

| Package | Rank | Test, without digits | Test, all | Development, without digits | Development, all |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 95.6 | 95.3 | 95.7 | 95.4 |
| lindera (IPADIC) | 2 | 92.0 | 88.8 | — | — |
| lindera (UniDic) | 3 | 80.7 | 78.3 | — | — |
| kuroshiro | 4 | 92.0 | 87.3 | 91.2 | 87.0 |
| sudachi (mode C) | 5 | 78.8 | 75.2 | — | — |

<!-- /bench:sentences -->

<!-- bench:sentences:ja -->

文全体のひらがなの読みが一致したときだけ、正解とします。句読点、記号、空白は比べません。正しい読みは、Tatoebaの会員が確認したもので、8文に1文を使いました。テスト用データ（6,757文）は、読みのきまりを選ぶのには使っていません。ただし、モデルに入れる単語を選ぶときに数えた文章には、この文も含まれます。開発用データ（6,779文）は、パッケージを作るときに使いました。kuromojiはkuroshiroを通して使いました。linderaとsudachiは単語の読みをつなげ、読みのない単語は書かれたままにしました。Kirimojiには算用数字の数を読むきまりがありますが、ここで使ったほかのパッケージにはありません。数字なしの列もあわせて比べてください。単位は％です。

| パッケージ | 順位 | テスト用（数字なし） | テスト用（すべて） | 開発用（数字なし） | 開発用（すべて） |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 95.6 | 95.3 | 95.7 | 95.4 |
| lindera (IPADIC) | 2 | 92.0 | 88.8 | — | — |
| lindera (UniDic) | 3 | 80.7 | 78.3 | — | — |
| kuroshiro | 4 | 92.0 | 87.3 | 91.2 | 87.0 |
| sudachi（モードC） | 5 | 78.8 | 75.2 | — | — |

<!-- /bench:sentences:ja -->

[Every table / すべての表](docs/guides/comparison.md)

## More text processing packages / そのほかのテキスト処理パッケージ

Each one does a different job.

それぞれ役割が違います。

| Package / パッケージ | What it does | できること |
| --- | --- | --- |
| [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) | Finds the closest word in a long list (“did you mean?”), near-duplicates, and how similar two strings are. | 長いリストから、いちばん近い単語を探します（「もしかして」機能）。よく似た項目を見つけたり、二つの文字列がどれだけ似ているかを調べたりもできます。 |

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

切り文字（きりもじ）は、看板などに使う、切り抜いた文字のことです。このパッケージは、文章を単語に切り分けます。名前には、多くのJavaScriptプログラムで使われている `kuromoji` への敬意も込めています。`kuromoji` とは関係がなく、そのコードもデータも使っていません。

## Licence and credits / ライセンスとクレジット

The code is MIT. A model holds words and costs from UniDic-mecab 2.1.2 (BSD), and its notice travels with it:
[NOTICE.md](NOTICE.md).

コードのライセンスはMITです。モデルの単語とコストはUniDic-mecab 2.1.2（BSD）のもので、その著作権表示を一緒に配布します。[NOTICE.md](NOTICE.md) を見てください。
