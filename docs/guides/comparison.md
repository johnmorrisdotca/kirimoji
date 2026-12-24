---
title: "How it compares"
section: explanation
order: 6
description: "Word borders, readings, speed and size beside other packages."
---

Every figure was measured with the programs in `compare/`, and the tables are made from `compare/figures.json`. Splitting was measured with short words (`units: "short"`) unless a table says otherwise. Settings were chosen on GSD dev; results are on GSD test, PUD and KNBC. Press a column's heading to sort by it.

## Where others are better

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

## Word borders

![Graph of the table below.](../images/size.svg)

![Graph of the table below.](../images/borders.svg)

<!-- bench:borders -->

Words with both ends right, in percent (word F1). “Figures joined” counts a number written in digits as one word for every package. GSD and PUD follow UniDic's idea of a word, which favours the packages built on it; KNBC (blogs) follows another dictionary. budoux splits phrases, not words.

| Package | Download | GSD | GSD, figures joined | PUD | PUD, figures joined | KNBC blogs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 69.58 MB | 97.3 | 99.0 | 96.5 | 98.8 | — |
| lindera (UniDic) | 47.23 MB | 96.9 | 98.5 | 96.2 | 98.5 | 78.2 |
| kuromoji | 17.86 MB | 92.2 | 92.1 | 93.2 | 93.1 | 78.0 |
| lindera (IPADIC) | 11.39 MB | 92.4 | 92.3 | 94.0 | 93.9 | 78.1 |
| **Kirimoji (m)** | 1.50 MB | 98.2 | 98.2 | 98.7 | 98.7 | 78.4 |
| **Kirimoji (m1)** | 1.13 MB | 97.0 | 97.0 | 98.2 | 98.2 | 77.6 |
| **Kirimoji (s)** | 233 kB | 89.9 | 89.9 | 94.2 | 94.2 | 72.5 |
| **Kirimoji (xs)** | 92 kB | 59.5 | 59.5 | 65.3 | 65.3 | 50.8 |
| budoux | 11 kB | 4.9 | 4.9 | 4.4 | 4.4 | 11.2 |
| tiny-segmenter | 9 kB | 87.2 | 88.8 | 89.2 | 91.4 | 71.4 |
| Intl.Segmenter | 0 | 80.4 | 80.4 | 83.3 | 83.3 | 72.6 |

<!-- /bench:borders -->

## Readings and dictionary forms

<!-- bench:readings -->

Words written with kanji that are cut and read as the corpus has them, and verbs, adjectives and auxiliaries given their dictionary form, in percent. The other packages give no readings.

| Package | Readings, GSD | Readings, PUD | Readings, KNBC | Forms, GSD | Forms, PUD |
| --- | ---: | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 96.4 | 96.9 | — | 99.1 | 99.5 |
| lindera (UniDic) | 95.8 | 96.6 | 74.2 | 99.1 | 99.5 |
| kuromoji | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 |
| lindera (IPADIC) | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 |
| **Kirimoji (m)** | 96.3 | 98.0 | 77.1 | 97.7 | 98.6 |
| **Kirimoji (m1)** | 94.5 | 97.2 | 76.4 | 95.9 | 97.5 |
| **Kirimoji (s)** | 82.0 | 89.2 | 68.1 | 89.4 | 93.2 |
| **Kirimoji (xs)** | 24.8 | 28.3 | 23.9 | 56.3 | 61.8 |

<!-- /bench:readings -->

## Whole sentences

![Graph of the table below.](../images/sentences.svg)

<!-- bench:sentences -->

A sentence counts only when its whole reading in hiragana is right. Tatoeba's sentences with readings checked by a member: 6,757 not looked at while working, 6,779 used while working. In percent.

| Package | Unseen, without figures | Unseen, all | Working, without figures | Working, all |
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

The share of the corpus's words found. “Not in UniDic” is measured against the dictionary our models are cut from, so it is hard on everything built from it.

| Package | Names, GSD | Names, PUD | Not in UniDic, GSD | Not in UniDic, PUD |
| --- | ---: | ---: | ---: | ---: |
| sudachi (mode C) | 94.2 | 92.5 | 25.0 | 35.3 |
| lindera (UniDic) | 91.7 | 89.6 | 19.1 | 30.6 |
| kuromoji | 83.1 | 80.8 | 75.7 | 78.8 |
| lindera (IPADIC) | 85.9 | 92.3 | 77.2 | 89.5 |
| **Kirimoji (m)** | 92.7 | 94.9 | 66.9 | 80.1 |
| **Kirimoji (m1)** | 88.8 | 94.7 | 66.9 | 80.4 |
| **Kirimoji (s)** | 67.1 | 92.7 | 66.2 | 82.3 |
| tiny-segmenter | 86.9 | 94.6 | 41.2 | 49.8 |
| Intl.Segmenter | 80.5 | 83.8 | 65.4 | 76.7 |

<!-- /bench:hard -->

## Speed

![Graph of the table below.](../images/speed.svg)

<!-- bench:speed -->

Characters a second on an 18-core M5 Max MacBook Pro in Node, best of 9 turns, and the time to the first result in a new process. lindera was timed as its native add-on (version 7.4.2), not the WebAssembly build whose size is given. sudachi takes about a tenth of a second for any call and is not listed.

| Package | Long text, characters/s | Short messages, characters/s | First result, ms |
| --- | ---: | ---: | ---: |
| Intl.Segmenter | 8,056,153 | 5,885,706 | 6 |
| kuromoji | 885,728 | 951,533 | 83 |
| lindera (IPADIC) | 1,603,902 | 1,295,007 | 4 |
| lindera (UniDic) | 724,847 | 631,713 | 4 |
| **Kirimoji (xs)** | 1,639,984 | 1,476,982 | 6 |
| **Kirimoji (s)** | 1,361,674 | 1,245,505 | 9 |
| **Kirimoji (m1)** | 1,192,084 | 1,104,761 | 21 |
| **Kirimoji (m)** | 1,157,591 | 1,057,669 | 27 |

<!-- /bench:speed -->

## Furigana

<!-- bench:furigana -->

Characters a second on the same MacBook, each from a text to the finished output.

| Output | kuroshiro, long text | Kirimoji, long text | kuroshiro, short messages | Kirimoji, short messages |
| --- | ---: | ---: | ---: | ---: |
| ruby HTML | 675,557 | 939,166 | 640,984 | 865,098 |
| hiragana | 728,391 | 1,043,255 | 713,857 | 924,758 |
| romaji | 332,681 | 737,421 | 332,322 | 644,643 |

<!-- /bench:furigana -->

## Short and long words

The share of `kuromoji`'s words that come out the same, on 1,000 sentences of each kind.

| Sentences | Short | Long |
| --- | ---: | ---: |
| News (GSD test and PUD) | 93.8% | 89.7% |
| Everyday (Tatoeba) | 94.4% | 93.1% |

## Another test

300 everyday sentences written for this package by someone who had not seen the program, read in hiragana and right only when the whole sentence is: Kirimoji read 283 of the 300, and 249 of the 266 without figures, where `kuroshiro` read 227 of those 266. The sentences are not in the repository.

## Limits of these tests

- GSD and PUD cut words as the UniDic dictionary does, and this package is built from it. On KNBC, which does not, the packages are close together.
- The words a model keeps were chosen by counting free text that includes Tatoeba's sentences, among them the ones read above. The counts choose words, not readings.
- We wrote the everyday test and chose its words.
- One computer. Ratios say more than the figures.
