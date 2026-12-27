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

Use `models/m` as a rule. There are two smaller models: `models/m1` (<!--f:download.m1-->1.14 MB<!--/f-->) leaves out rarer words, and
`models/s` (<!--f:download.s-->245 kB<!--/f-->) makes many more errors. [Choosing a model](docs/guides/getting-started.md#choosing-a-model)

ふつうは `models/m` を使います。小さいモデルも二つあります。`models/m1`（<!--f:download.m1-->1.14 MB<!--/f-->）はめずらしい単語を省いたもので、`models/s`（<!--f:download.s-->245 kB<!--/f-->）はとても小さいかわりに誤りがずっと多くなります。[モデルの選び方](docs/guides/ja/getting-started.md#モデルの選び方)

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

## Command line / コマンドライン

The `kirimoji` command splits the lines of files, or of standard input, and writes the words with a space between them. With `--json`, each line is a JSON array of words.

`kirimoji` コマンドは、ファイルや標準入力の文章を一行ずつ単語に分けて、単語の間に空白を入れて出力します。`--json` を付けると、一行ごとに単語のJSON配列を出力します。

```sh
$ echo "東京に行った" | npx @johnmorrisdotca/kirimoji
東京 に 行っ た
$ echo "本を読む" | npx @johnmorrisdotca/kirimoji --json
["本","を","読む"]
```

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

## Contributing / 開発への参加

[Contributing](CONTRIBUTING.md) has the commands and says how a change is judged. To cite the package, use
[CITATION.cff](CITATION.cff) or "Cite this repository" on GitHub.

テストの実行方法と参加のしかたは [CONTRIBUTING.md](CONTRIBUTING.md)（英語）にあります。引用するときは、[CITATION.cff](CITATION.cff) か、GitHub の "Cite this repository" を使ってください。

## The family / ファミリー

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Kirimoji is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Kirimoji は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

**Text tools / テキストツール**

- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) (ルーディシュタイン), [demo](https://johnmorrisdotca.github.io/ludishtein/): the closest word in a list.
  いちばん近い単語の検索。

**Language / ことばと文字**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首), [demo](https://johnmorrisdotca.github.io/bushu/): find a kanji by its parts.
  漢字を部品から探す。
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書), [demo](https://johnmorrisdotca.github.io/jisho/): Japanese words and kanji.
  日本語の単語と漢字。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉), [demo](https://johnmorrisdotca.github.io/kotoba/): word lists and word-game rules.
  単語リストとことば遊びのルール。
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。

**Developer tools / 開発ツール**

- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。
- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ), [demo](https://spxis.github.io/rest-in-pieces/): seeded test data and REST APIs.
  シード値で再現できるテストデータと REST API。
- [SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client) (スミラブ・クライアント), [demo](https://johnmorrisdotca.github.io/sumilabu-client/): a ticket and telemetry client.
  チケットとテレメトリーのクライアント。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。

**Countries & places / 国と地域**

- [Address Plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス), [demo](https://johnmorrisdotca.github.io/address-plus/): address parsing and formatting.
  住所の解析と整形。
- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図), [demo](https://johnmorrisdotca.github.io/chizu/): maps of the world and its regions.
  世界と各地域の地図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kinshu](https://github.com/johnmorrisdotca/kinshu) (金種), [demo](https://johnmorrisdotca.github.io/kinshu/): currencies, cash and exchange rates.
  通貨、現金、為替レート。
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国), [demo](https://johnmorrisdotca.github.io/kuni/): countries and their regions.
  世界の国と行政区画。

**Icons & drawings / アイコンとイラスト**

- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱), [demo](https://johnmorrisdotca.github.io/hako-devices/): computer, phone and console drawings.
  コンピューター、携帯電話、ゲーム機の図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋), [demo](https://johnmorrisdotca.github.io/kamon-crests/): Japanese family crests as SVG.
  日本の家紋を SVG で。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦), [demo](https://johnmorrisdotca.github.io/koyomi-calendars/): calendar icons and calendars as SVG.
  SVG のカレンダーアイコンと月間カレンダー。

**Fonts / フォント**

- [Asanova](https://github.com/johnmorrisdotca/asanova) (アサノヴァ), [demo](https://johnmorrisdotca.github.io/asanova/): a single-case Latin and kana display font.
  欧文大文字とかなの見出し用書体。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Microma JP](https://github.com/johnmorrisdotca/michroma-jp) (ミクロマ), [demo](https://johnmorrisdotca.github.io/michroma-jp/): a wide Latin and kana display font.
  横長の欧文・かなの見出し用書体。
- [Moji Editor](https://github.com/johnmorrisdotca/moji-editor) (文字エディター), [demo](https://johnmorrisdotca.github.io/moji-editor/): an open-source glyph editor.
  フォントの字形を描くオープンソースのエディター。

**Sports / スポーツ**

- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場), [demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/): sports venues drawn to scale.
  縮尺どおりに描いた競技場。
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言), [demo](https://johnmorrisdotca.github.io/meigen-sports/): sports quotations and history.
  スポーツの名言と歴史。
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手), [demo](https://johnmorrisdotca.github.io/senshu-jerseys/): sports jerseys and kits as SVG.
  SVG のスポーツ用ジャージとユニフォーム。
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦), [demo](https://johnmorrisdotca.github.io/taisen-brackets/): tournament brackets as SVG.
  SVG のトーナメント表。

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星), [demo](https://johnmorrisdotca.github.io/hoshi-stars/): stars, constellations and sky maps.
  恒星、星座、星図。
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船), [demo](https://johnmorrisdotca.github.io/uchusen-rockets/): rocket drawings and 3D views.
  ロケットの図と3D表示。
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星), [demo](https://johnmorrisdotca.github.io/wakusei-planets/): the Sun, planets and moons.
  太陽、惑星、衛星。

**Games — board / ボードゲーム**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ), [demo](https://johnmorrisdotca.github.io/domino/): dominoes and Mexican Train.
  ドミノとメキシカントレイン。
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人), [demo](https://johnmorrisdotca.github.io/gunjin/): hidden-rank strategy games.
  駒の階級を隠して遊ぶ戦略ゲーム。
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ), [demo](https://johnmorrisdotca.github.io/narabe/): abstract board games on one engine.
  一つのエンジンで動くアブストラクトゲーム。
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六), [demo](https://johnmorrisdotca.github.io/sugoroku/): backgammon and its variants.
  バックギャモンとその派生ルール。
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下), [demo](https://johnmorrisdotca.github.io/tenka/): a conquest game on a real map.
  実際の地図で遊ぶ征服ゲーム。

**Games — cards & tiles / カードと牌のゲーム**

- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札), [demo](https://johnmorrisdotca.github.io/fuda-cards/): frames for collectible cards.
  コレクション用のカード枠。
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ), [demo](https://johnmorrisdotca.github.io/hitotsu/): a coloured-card shedding game.
  色つきのカードを出し切るゲーム。
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ), [demo](https://johnmorrisdotca.github.io/jarajara/): mahjong tiles as SVG.
  SVG の麻雀牌。
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字), [demo](https://johnmorrisdotca.github.io/kumimoji/): a fast crossword tile game.
  文字タイルをクロスワードのように並べて速さを競うゲーム。
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ), [demo](https://johnmorrisdotca.github.io/toranpu/): playing cards and solitaire.
  トランプとソリティア。

**Games — puzzles / パズルゲーム**

- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石), [demo](https://johnmorrisdotca.github.io/houseki/): gem matching puzzles.
  宝石をそろえるパズル。
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷), [demo](https://johnmorrisdotca.github.io/jirai/): minesweeper with no guessing.
  当てずっぽうに頼らず解けるマインスイーパー。
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり), [demo](https://johnmorrisdotca.github.io/karakuri/): eight hyper-casual puzzles.
  手軽に遊べる8種類のパズル。
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数), [demo](https://johnmorrisdotca.github.io/kazu/): Sudoku and other number puzzles.
  ナンプレなどの数字パズル。
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ), [demo](https://johnmorrisdotca.github.io/kyuubu/): a cube puzzle, 2×2 to 7×7.
  回して遊ぶキューブパズル（2×2〜7×7）。
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮), [demo](https://johnmorrisdotca.github.io/meikyuu/): mazes on grids of many shapes.
  さまざまな形のマスで作る迷路。
- [Suido](https://github.com/johnmorrisdotca/suido) (水道), [demo](https://johnmorrisdotca.github.io/suido/): a pipe puzzle.
  パイプをつなぐパズル。
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石), [demo](https://johnmorrisdotca.github.io/tobiishi/): peg solitaire.
  ペグ・ソリティア。
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ), [demo](https://johnmorrisdotca.github.io/tsunagi/): a connect-the-pairs puzzle.
  線をつなぐ論理パズル。

**Games — dice & random / ダイスと乱数**

- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ), [demo](https://johnmorrisdotca.github.io/korokoro/): dice and their odds.
  ダイスと出目の確率。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。


**This package is Kirimoji.** All the demos share one header and footer and link to each other.

**このパッケージは Kirimoji です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## Licence and credits / ライセンスとクレジット

The code is MIT. A model holds words and costs from UniDic-mecab 2.1.2 (BSD), and its notice travels with it:
[NOTICE.md](NOTICE.md).

コードのライセンスはMITです。モデルの単語とコストはUniDic-mecab 2.1.2（BSD）のもので、その著作権表示を一緒に配布します。[NOTICE.md](NOTICE.md) を見てください。
