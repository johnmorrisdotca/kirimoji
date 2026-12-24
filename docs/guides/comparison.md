---
title: "How it compares"
section: explanation
order: 6
description: "Word borders, readings, speed and size beside other packages."
---

Every figure was measured with the programs in `compare/`, and the tables are made from `compare/figures.json`. Splitting was measured with short words (`units: "short"`) unless a table says otherwise. Settings were chosen on GSD dev; results are on GSD test, PUD and KNBC. Press a column's heading to sort by it.

## Where others are better

<!-- bench:summary -->

★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Accuracy is in percent, averaged over three public texts marked by hand: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). Whole sentences are Tatoeba's unseen ones; kuromoji reads them through kuroshiro, and lindera and sudachi by joining the readings of their words. — means the package gives no such thing, or was not measured. Intl.Segmenter is part of the browser, so it downloads nothing.

| Package | Word borders | Readings | Whole sentences | Dictionary forms | Long text, characters/s | First result, ms | Download |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 90.9 | 89.4 | 75.2 | 81.8 ★ | 17,544 | 1,898 | 69.58 MB |
| lindera (UniDic) | 90.4 | 88.9 | 78.3 | 81.8 ★ | 673,555 | 5 | 47.23 MB |
| kuromoji | 87.8 | 84.0 | 87.3 | 72.9 | 763,201 | 87 | 17.86 MB |
| lindera (IPADIC) | 88.2 | 84.0 | 88.8 | 72.9 | 1,517,384 | 4 | 11.39 MB |
| **Kirimoji (m)** | 92.0 ★ | 90.5 ★ | 95.1 ★ | 80.8 ▾ | 991,806 ▾ | 29 ▾ | 1.50 MB ▾ |
| budoux | 6.8 | — | — | — | 1,931,467 | 43 | 11 kB |
| tiny-segmenter | 82.6 | — | — | — | 681,341 | 2 ★ | 9 kB ★ |
| Intl.Segmenter | 78.8 | — | — | — | 7,903,940 ★ | 6 | 0 |

<!-- /bench:summary -->

## Overall ranking

<!-- bench:ranking -->

Only the packages that give readings are ranked. In each column of the summary, a package gets 1 for the best figure and less the further it is behind: for accuracy, the best one's share of mistakes divided by its own; for speed, its speed divided by the best; for first result and download, the best divided by its own. The score is the geometric mean of those, with weights: word borders 3, readings 3, whole sentences 2, dictionary forms 2, download 2, long text 1, first result 1. The weights are a judgement, so two more columns show how much depends on it: how often each package comes first when the weights are drawn at random (10,000 draws), and its place if accuracy is scored as figure divided by best figure, which lets download and speed count for far more.

| Place | Package | Score | First with random weights, % | Place, simple ratios |
| ---: | --- | ---: | ---: | ---: |
| **1** | Kirimoji (m) | 0.84 | 74.8 | 1 |
| 2 | lindera (IPADIC) | 0.52 | 23.1 | 2 |
| 3 | lindera (UniDic) | 0.43 | 2.2 | 3 |
| 4 | kuromoji | 0.36 | 0.0 | 4 |
| 5 | sudachi (mode C) | 0.20 | 0.0 | 5 |

<!-- /bench:ranking -->

## Measure by measure

<!-- bench:ahead -->

One row for every measure on these pages where another package does better than the 1.5 MB model, found from the figures: the best such package, and how many are ahead. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand.

| Measure | Best other package | Its figure | Kirimoji (m) | Packages ahead |
| --- | --- | ---: | ---: | ---: |
| Word borders, digits joined, GSD (%) | sudachi (mode C) | 99.0 | 98.4 | 2 |
| Readings, GSD (%) | sudachi (mode C) | 96.4 | 96.3 | 1 |
| Dictionary forms, GSD (%) | sudachi (mode C) | 99.1 | 97.7 | 2 |
| Names, GSD (%) | sudachi (mode C) | 94.2 | 93.9 | 1 |
| Words not in UniDic, GSD (%) | lindera (IPADIC) | 77.2 | 75.0 | 2 |
| Dictionary forms, PUD (%) | sudachi (mode C) | 99.5 | 98.6 | 2 |
| Words not in UniDic, PUD (%) | lindera (IPADIC) | 89.5 | 85.8 | 1 |
| Word borders, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 1 |
| Word borders, digits joined, KNBC (%) | sudachi (mode C) | 78.9 | 78.5 | 4 |
| Dictionary forms, KNBC (%) | sudachi (mode C) | 46.8 | 46.1 | 2 |
| Words not in UniDic, KNBC (%) | budoux | 23.7 | 3.2 | 5 |
| Speed, long text (characters/s) | Intl.Segmenter | 7,903,940 | 991,806 | 3 |
| Speed, short messages (characters/s) | Intl.Segmenter | 5,892,778 | 924,902 | 3 |
| First result (ms, lower is better) | tiny-segmenter | 2 | 29 | 4 |
| Download (bytes, lower is better) | tiny-segmenter | 8,897 | 1,504,014 | 2 |

<!-- /bench:ahead -->

## Word borders

![Graph of the table below.](../images/size.svg)

![Graph of the table below.](../images/borders.svg)

<!-- bench:borders -->

Words with both ends right, in percent (word F1). GSD (sentences from web pages), PUD (from news and Wikipedia) and KNBC (from blogs) are public texts whose words people marked by hand. “Digits joined” counts a number written in digits as one word for every package. GSD and PUD follow UniDic's idea of a word, which favours the packages built on it; KNBC follows another dictionary. budoux splits phrases, not words.

| Package | Download | GSD | GSD, digits joined | PUD | PUD, digits joined | KNBC blogs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 69.58 MB | 97.3 | 99.0 | 96.5 | 98.8 | 78.9 |
| lindera (UniDic) | 47.23 MB | 96.9 | 98.5 | 96.2 | 98.5 | 78.2 |
| kuromoji | 17.86 MB | 92.2 | 92.1 | 93.2 | 93.1 | 78.0 |
| lindera (IPADIC) | 11.39 MB | 92.4 | 92.3 | 94.0 | 93.9 | 78.1 |
| **Kirimoji (m)** | 1.50 MB | 98.4 | 98.4 | 99.0 | 99.0 | 78.5 |
| **Kirimoji (m1)** | 1.13 MB | 97.2 | 97.2 | 98.5 | 98.5 | 77.7 |
| **Kirimoji (s)** | 237 kB | 90.0 | 90.0 | 94.4 | 94.4 | 72.7 |
| **Kirimoji (xs)** | 95 kB | 59.9 | 59.9 | 65.6 | 65.6 | 51.0 |
| budoux | 11 kB | 4.9 | 4.9 | 4.4 | 4.4 | 11.2 |
| tiny-segmenter | 9 kB | 87.2 | 88.8 | 89.2 | 91.4 | 71.4 |
| Intl.Segmenter | 0 | 80.4 | 80.4 | 83.3 | 83.3 | 72.6 |

<!-- /bench:borders -->

## Readings and dictionary forms

<!-- bench:readings -->

Words written with kanji that are cut and read as the corpus has them, and verbs, adjectives and auxiliaries given their dictionary form, in percent. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand. The other packages give no readings.

| Package | Readings, GSD | Readings, PUD | Readings, KNBC | Forms, GSD | Forms, PUD |
| --- | ---: | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 96.4 | 96.9 | 74.9 | 99.1 | 99.5 |
| lindera (UniDic) | 95.8 | 96.6 | 74.2 | 99.1 | 99.5 |
| kuromoji | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 |
| lindera (IPADIC) | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 |
| **Kirimoji (m)** | 96.3 | 98.0 | 77.2 | 97.7 | 98.6 |
| **Kirimoji (m1)** | 94.5 | 97.2 | 76.4 | 95.9 | 97.5 |
| **Kirimoji (s)** | 82.0 | 89.2 | 68.1 | 89.4 | 93.2 |
| **Kirimoji (xs)** | 24.8 | 28.3 | 23.9 | 56.3 | 61.8 |

<!-- /bench:readings -->

## Whole sentences

![Graph of the table below.](../images/sentences.svg)

<!-- bench:sentences -->

A sentence counts only when its whole reading in hiragana is right. Tatoeba's sentences with readings checked by a member: 6,757 not looked at while working, 6,779 used while working. In percent.

| Package | Unseen, without digits | Unseen, all | Working, without digits | Working, all |
| --- | ---: | ---: | ---: | ---: |
| kuroshiro | 92.0 | 87.3 | 91.2 | 87.0 |
| **Kirimoji (m)** | 95.5 | 95.1 | 95.7 | 95.4 |

<!-- /bench:sentences -->

## Everyday text

<!-- bench:everyday -->

Dates, times, money, counters, names, places and the like, 729 marked words in sentences written for this project and not looked at while working. In percent.

| Package | Cut right | Cut and read right |
| --- | ---: | ---: |
| kuromoji | 92.3 | 70.9 |
| lindera (IPADIC) | 92.2 | 70.9 |
| **Kirimoji (m)** | 94.8 | 91.8 |

<!-- /bench:everyday -->

## Names and unknown words

<!-- bench:hard -->

The share of the corpus's words found. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand. “Not in UniDic” counts the corpus's words that the dictionary our models come from does not hold as one word. Many are inflected forms or phrases that a corpus counts as one word (KNBC counts でも and このような as one), so a package built on that dictionary cuts them by its rules and scores low there.

| Package | Names, GSD | Names, PUD | Not in UniDic, GSD | Not in UniDic, PUD |
| --- | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 94.2 | 92.5 | 25.0 | 35.3 |
| lindera (UniDic) | 91.7 | 89.6 | 19.1 | 30.6 |
| kuromoji | 83.1 | 80.8 | 75.7 | 78.8 |
| lindera (IPADIC) | 85.9 | 92.3 | 77.2 | 89.5 |
| **Kirimoji (m)** | 93.9 | 96.9 | 75.0 | 85.8 |
| **Kirimoji (m1)** | 90.1 | 96.7 | 75.0 | 86.2 |
| **Kirimoji (s)** | 68.4 | 94.6 | 73.5 | 87.6 |
| tiny-segmenter | 86.9 | 94.6 | 41.2 | 49.8 |
| Intl.Segmenter | 80.5 | 83.8 | 65.4 | 76.7 |

<!-- /bench:hard -->

## Speed

![Graph of the table below.](../images/speed.svg)

<!-- bench:speed -->

Characters a second on an 18-core M5 Max MacBook Pro in Node, best of 9 turns, and the time to the first result in a new process. lindera was timed as its native add-on (version 7.4.2), not the WebAssembly build whose size is given. sudachi takes about a tenth of a second for any call, so it was timed on a smaller sample.

| Package | Long text, characters/s | Short messages, characters/s | First result, ms |
| --- | ---: | ---: | ---: |
| Intl.Segmenter | 7,903,940 | 5,892,778 | 6 |
| tiny-segmenter | 681,341 | 701,685 | 2 |
| budoux | 1,931,467 | 2,078,569 | 43 |
| kuromoji | 763,201 | 818,377 | 87 |
| lindera (IPADIC) | 1,517,384 | 1,226,292 | 4 |
| lindera (UniDic) | 673,555 | 601,957 | 5 |
| sudachi (mode C) | 17,544 | 278 | 1,898 |
| **Kirimoji (xs)** | 1,487,180 | 1,360,563 | 7 |
| **Kirimoji (s)** | 1,227,243 | 1,089,610 | 10 |
| **Kirimoji (m1)** | 1,032,809 | 944,959 | 22 |
| **Kirimoji (m)** | 991,806 | 924,902 | 29 |

<!-- /bench:speed -->

## Furigana

<!-- bench:furigana -->

Characters a second on the same MacBook, each from a text to the finished output.

| Output | kuroshiro, long text | Kirimoji, long text | kuroshiro, short messages | Kirimoji, short messages |
| --- | ---: | ---: | ---: | ---: |
| ruby HTML | 690,576 | 972,342 | 663,407 | 884,234 |
| hiragana | 749,789 | 1,067,788 | 778,414 | 963,119 |
| romaji | 344,342 | 767,146 | 347,701 | 691,457 |

<!-- /bench:furigana -->

## Short and long words

The share of `kuromoji`'s words that come out the same, on 1,000 sentences of each kind.

| Sentences | Short | Long |
| --- | ---: | ---: |
| News (GSD test and PUD) | 94.0% | 89.8% |
| Everyday (Tatoeba) | 94.4% | 93.1% |

## Another test

300 everyday sentences written for this package by someone who had not seen the program, read in hiragana and right only when the whole sentence is: Kirimoji read 290 of the 300, and 256 of the 266 without digits, where `kuroshiro` read 227 of the 300 and 227 of the 266. The sentences are not in the repository.

## Limits of these tests

- GSD and PUD cut words as the UniDic dictionary does, and this package is built from it. On KNBC, which does not, the packages are close together.
- The words a model keeps were chosen by counting free text that includes Tatoeba's sentences, among them the ones read above. The counts choose words, not readings.
- We wrote the everyday test and chose its words.
- One computer. Ratios say more than the figures.
