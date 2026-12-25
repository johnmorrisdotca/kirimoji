---
title: "How it compares"
section: explanation
order: 6
description: "Word segmentation, readings, speed and download size compared with other packages."
---

Every figure was measured with the programs in `compare/`, and the tables are made from `compare/figures.json`. Kirimoji was measured with short words (`units: "short"`) unless a table says otherwise. Model settings were chosen on GSD dev; results are on GSD test, PUD and KNBC. Those three were also scored more than once while the package was being built, so they are not wholly untouched tests. Press a column's heading to sort by it.

Versions: `kuromoji` 0.1.2 and `@sglkc/kuromoji` 1.1.0 (both IPADIC); `kuroshiro` 1.2.0 with `kuroshiro-analyzer-kuromoji` 1.1.0; `lindera` 7.4.3 with IPADIC or UniDic 2.1.2; `sudachi` 0.1.5 from npm with its built-in dictionary; `budoux` 0.11.0; `tiny-segmenter` 0.2.0. Each was used with its default settings, except that sudachi was run in mode C (long units), because modes A and B returned nothing in this build. Its figures are for this npm build only. For lindera with UniDic, kana readings are worked out from the dictionary's pronunciation and dictionary form by this project's code. MeCab itself was not measured.

## Where others are better

<!-- bench:summary -->

★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Word segmentation (F1), readings and dictionary forms (the share of the corpus's words got right) are percentages, each the plain average over three test sets: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). “Whole sentences” is the percentage of Tatoeba test sentences whose whole reading is correct. The tables for each measure give the definitions. “Long text” is splitting speed and “first split” the time to load and split one sentence. — means the package gives no such thing, or was not measured. Intl.Segmenter is built into the browser and Node (it was measured in Node), so it has no download. “Memory” is what a package adds to a process by loading and splitting 100,000 characters, private memory and file pages together (Node 26 on Linux, arm64, in Docker; the middle of 3 runs); sudachi was given only 5,000, as it does not finish 100,000 in reasonable time. Private memory belongs to the process alone. File pages are parts of files read from disk, such as a dictionary; the system can drop them, and several processes can share them.

| Package | Rank | Word segmentation | Readings | Whole sentences | Dictionary forms | Long text, characters/s | First split, ms | Download | Memory, MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 92.0 ★ | 90.5 ★ | 95.3 ★ | 80.7 ▾ | 1,080,518 ▾ | 29 ▾ | 1.51 MB ▾ | 63 ▾ |
| lindera (IPADIC) | 2 | 88.2 | 84.0 | 88.8 | 72.9 | 1,626,829 | 4 | 11.39 MB | 55 |
| lindera (UniDic) | 3 | 90.4 | 88.9 | 78.3 | 81.8 ★ | 726,522 | 4 | 47.23 MB | 152 |
| kuromoji | 4 | 87.8 | 84.0 | 87.3 | 72.9 | 875,708 | 76 | 17.86 MB | 323 |
| sudachi (mode C) | 5 | 90.9 | 89.4 | 75.2 | 81.8 ★ | 19,017 | 1,695 | 69.58 MB | 638 |
| budoux | — | 6.8 | — | — | — | 2,187,282 | 40 | 11 kB | 45 |
| tiny-segmenter | — | 82.6 | — | — | — | 752,562 | 1 ★ | 9 kB ★ | 15 ★ |
| Intl.Segmenter | — | 78.8 | — | — | — | 7,527,092 ★ | 6 | 0 | 18 |

<!-- /bench:summary -->

## Overall ranking

<!-- bench:ranking -->

Only the packages that give readings are ranked. For each measure in the summary, the best of them scores 1 and the others less: for accuracy, the lowest error rate (100 minus the figure) divided by the package's own; for speed, its speed divided by the highest; for first split, download and memory, the smallest divided by its own. The overall score is the weighted geometric mean, with weights: word segmentation 3, readings 3, whole sentences 2, dictionary forms 2, download 2, memory 2, long text 1, first split 1. Memory is the total, private memory and file pages together, as that is all the memory a package makes the computer use, however it loads its dictionary; it is scored by the same rule as download size, with the same weight. This project chose the weights, so two more columns test that choice: the percentage of 10,000 random sets of weights (every mix equally likely) under which the package comes first, and its place when accuracy is scored as the package's figure divided by the best figure, which gives speed and download much more influence. If only private memory is counted, kirimoji (m) comes first by the main score (0.60; lindera (IPADIC) 0.56), lindera (IPADIC) comes first under the most random weights (57.0%), and lindera (IPADIC) is first under the second scoring.

| Place | Package | Score | First under random weights, % | Place, second scoring |
| ---: | --- | ---: | ---: | ---: |
| **1** | kirimoji (m) | 0.84 | 73.0 | 1 |
| 2 | lindera (IPADIC) | 0.56 | 25.7 | 2 |
| 3 | lindera (UniDic) | 0.42 | 1.2 | 3 |
| 4 | kuromoji | 0.33 | 0.0 | 4 |
| 5 | sudachi (mode C) | 0.18 | 0.0 | 5 |

<!-- /bench:ranking -->

## Where another package is ahead, measure by measure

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
| Speed, long text (characters/s) | Intl.Segmenter | 7,527,092 | 1,080,518 | 3 |
| Speed, short messages (characters/s) | Intl.Segmenter | 6,126,805 | 1,008,200 | 3 |
| First split (ms, lower is better) | tiny-segmenter | 1 | 29 | 4 |
| Memory (MB, lower is better) | tiny-segmenter | 15 | 63 | 4 |
| Private memory (MB, lower is better) | lindera (IPADIC) | 3 | 54 | 5 |
| Download (bytes, lower is better) | tiny-segmenter | 8,897 | 1,511,223 | 2 |

<!-- /bench:ahead -->

## Word segmentation

![Graph: download size by package.](../images/size.svg)

![Graph of the table below.](../images/borders.svg)

<!-- bench:borders -->

Word segmentation F1, in percent. A word is correct only when it starts and ends where the corpus's word does. Precision is the share of the package's words that are correct, recall the share of the corpus's words it finds, and F1 the harmonic mean of the two. Punctuation marks count as words. The test sets are public corpora annotated by people: GSD test (web pages; 543 sentences, 13,034 words), PUD (news and Wikipedia; 1,000 sentences, 28,788 words) and KNBC (blogs; 4,186 sentences, 66,922 words). “Numbers joined” counts a number written in digits as one word for every package. GSD and PUD use UniDic's short units, which favours packages built on UniDic; KNBC uses the standard of another analyzer, JUMAN. budoux splits phrases rather than words, so this does not measure what it is for.

| Package | Rank | Download | GSD | GSD, numbers joined | PUD | PUD, numbers joined | KNBC blogs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 1.51 MB | 98.4 | 98.4 | 99.0 | 99.0 | 78.5 |
| lindera (IPADIC) | 2 | 11.39 MB | 92.4 | 92.3 | 94.0 | 93.9 | 78.1 |
| lindera (UniDic) | 3 | 47.23 MB | 96.9 | 98.5 | 96.2 | 98.5 | 78.2 |
| kuromoji | 4 | 17.86 MB | 92.2 | 92.1 | 93.2 | 93.1 | 78.0 |
| sudachi (mode C) | 5 | 69.58 MB | 97.3 | 99.0 | 96.5 | 98.8 | 78.9 |
| **kirimoji (m1)** | — | 1.14 MB | 97.2 | 97.2 | 98.4 | 98.4 | 77.7 |
| **kirimoji (s)** | — | 244 kB | 90.1 | 90.1 | 94.4 | 94.4 | 72.7 |
| **kirimoji (xs)** | — | 102 kB | 59.9 | 59.9 | 65.7 | 65.7 | 51.1 |
| budoux | — | 11 kB | 4.9 | 4.9 | 4.4 | 4.4 | 11.2 |
| tiny-segmenter | — | 9 kB | 87.2 | 88.8 | 89.2 | 91.4 | 71.4 |
| Intl.Segmenter | — | 0 | 80.4 | 80.4 | 83.3 | 83.3 | 72.6 |

<!-- /bench:borders -->

## Readings and dictionary forms

<!-- bench:readings -->

Readings: the share of the corpus's words containing kanji that the package both segments and reads as the corpus does. Different spellings of a long vowel count as the same; where a word has a formal and an everyday reading (私), only the corpus's one counts. Forms (dictionary forms, or lemmas): the share of the corpus's verbs, adjectives and auxiliaries that are segmented correctly and given the corpus's dictionary form. Both are recall, in percent, on the GSD, PUD and KNBC test sets described under word segmentation. KNBC's dictionary forms follow other conventions and score low for every package; they are left out of this table but are part of the averages in the summary. Packages not listed give no readings.

| Package | Rank | Readings, GSD | Readings, PUD | Readings, KNBC | Forms, GSD | Forms, PUD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 96.3 | 98.1 | 77.2 | 97.5 | 98.6 |
| lindera (IPADIC) | 2 | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 |
| lindera (UniDic) | 3 | 95.8 | 96.6 | 74.2 | 99.1 | 99.5 |
| kuromoji | 4 | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 |
| sudachi (mode C) | 5 | 96.4 | 96.9 | 74.9 | 99.1 | 99.5 |
| **kirimoji (m1)** | — | 94.6 | 97.3 | 76.5 | 95.7 | 97.4 |
| **kirimoji (s)** | — | 82.2 | 89.5 | 68.3 | 89.8 | 93.2 |
| **kirimoji (xs)** | — | 25.0 | 28.4 | 24.0 | 56.8 | 62.5 |

<!-- /bench:readings -->

## Whole sentences

![Graph of the table below.](../images/sentences.svg)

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

## Numbers, dates, names and casual writing

<!-- bench:everyday -->

729 marked words (dates, times, money, counters, names, places, casual speech and the like) in test sentences that were not used to develop the package. This project wrote the sentences and chose the words, so it is not an independent test. “Segmented” means the word starts and ends correctly; “segmented and read” also needs the right reading. In percent. Only these three packages were measured.

| Package | Rank | Segmented correctly | Segmented and read correctly |
| --- | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 94.8 | 91.9 |
| lindera (IPADIC) | 2 | 92.2 | 70.9 |
| kuromoji | 4 | 92.3 | 70.9 |

<!-- /bench:everyday -->

## Names and words not in UniDic

<!-- bench:hard -->

Recall, in percent: the share of the corpus's words of each kind that the package segments correctly, on the GSD and PUD test sets. “Names” are proper nouns. “Not in UniDic” are words that UniDic 2.1.2, the source of Kirimoji's models, does not list as one entry. Many are inflected forms or phrases that a corpus counts as one word, so a package built on UniDic splits them by UniDic's rules and scores low.

| Package | Rank | Names, GSD | Names, PUD | Not in UniDic, GSD | Not in UniDic, PUD |
| --- | ---: | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 93.9 | 96.9 | 75.0 | 85.8 |
| lindera (IPADIC) | 2 | 85.9 | 92.3 | 77.2 | 89.5 |
| lindera (UniDic) | 3 | 91.7 | 89.6 | 19.1 | 30.6 |
| kuromoji | 4 | 83.1 | 80.8 | 75.7 | 78.8 |
| sudachi (mode C) | 5 | 94.2 | 92.5 | 25.0 | 35.3 |
| **kirimoji (m1)** | — | 90.1 | 96.7 | 75.0 | 86.2 |
| **kirimoji (s)** | — | 68.4 | 94.6 | 73.5 | 87.6 |
| tiny-segmenter | — | 86.9 | 94.6 | 41.2 | 49.8 |
| Intl.Segmenter | — | 80.5 | 83.8 | 65.4 | 76.7 |

<!-- /bench:hard -->

## Speed

![Graph of the table below.](../images/speed.svg)

<!-- bench:speed -->

Splitting speed in characters a second, in Node on one 18-core M5 Max MacBook Pro that was also doing other work, so compare the ratios rather than the figures. Long text is the GSD test and PUD sentences as one string; short messages are 2,000 KNBC sentences of up to 40 characters. Each is the best of 9 runs. “First split” is the time to load the package and its dictionary in a new process and split one sentence, best of 5. lindera was timed as its native add-on (version 7.4.3), not the WebAssembly build whose size is given. Every call to the sudachi build tested takes about a tenth of a second, so it was timed on a smaller sample.

| Package | Rank | Long text, characters/s | Short messages, characters/s | First split, ms |
| --- | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 1,080,518 | 1,008,200 | 29 |
| lindera (IPADIC) | 2 | 1,626,829 | 1,320,823 | 4 |
| lindera (UniDic) | 3 | 726,522 | 658,976 | 4 |
| kuromoji | 4 | 875,708 | 962,590 | 76 |
| sudachi (mode C) | 5 | 19,017 | 300 | 1,695 |
| Intl.Segmenter | — | 7,527,092 | 6,126,805 | 6 |
| tiny-segmenter | — | 752,562 | 791,041 | 1 |
| budoux | — | 2,187,282 | 2,332,089 | 40 |
| @sglkc/kuromoji | — | 868,405 | 959,855 | 74 |
| **kirimoji (xs)** | — | 1,476,139 | 1,355,971 | 8 |
| **kirimoji (s)** | — | 1,253,850 | 1,170,135 | 11 |
| **kirimoji (m1)** | — | 1,102,470 | 1,048,497 | 23 |

<!-- /bench:speed -->

## Memory

<!-- bench:memory -->

What each package adds to a process by loading and splitting 100,000 characters, in MB (Node 26 on Linux, arm64, in Docker; the middle of 3 runs by total); sudachi was given only 5,000. Private memory belongs to the process alone. File pages are parts of files read from disk, such as a dictionary; the system can drop them, and several processes can share them.

| Package | Rank | Total | Private | File pages |
| --- | ---: | ---: | ---: | ---: |
| **kirimoji (m)** | 1 | 63 | 54 | 9 |
| lindera (IPADIC) | 2 | 55 | 3 | 52 |
| lindera (UniDic) | 3 | 152 | 8 | 144 |
| kuromoji | 4 | 323 | 314 | 9 |
| sudachi (mode C) | 5 | 638 | 622 | 15 |
| @sglkc/kuromoji | — | 319 | 310 | 9 |
| **kirimoji (m1)** | — | 55 | 46 | 9 |
| **kirimoji (s)** | — | 37 | 28 | 9 |
| **kirimoji (xs)** | — | 36 | 27 | 9 |
| budoux | — | 45 | 31 | 14 |
| tiny-segmenter | — | 15 | 7 | 8 |
| Intl.Segmenter | — | 18 | 7 | 11 |

<!-- /bench:memory -->

## Furigana

<!-- bench:furigana -->

Speed only, in characters a second on the same MacBook, each from a text to the finished output. Long text is the GSD test sentences as one string; short messages are up to 1,000 KNBC sentences of up to 40 characters. Best of 7 runs.

| Output | kuroshiro, long text | kirimoji, long text | kuroshiro, short messages | kirimoji, short messages |
| --- | ---: | ---: | ---: | ---: |
| ruby HTML | 703,106 | 950,120 | 694,374 | 865,979 |
| hiragana | 763,245 | 1,037,678 | 770,711 | 922,973 |
| romaji | 353,782 | 753,223 | 348,346 | 681,628 |

<!-- /bench:furigana -->

## Short and long words

The share of `kuromoji`'s words that Kirimoji segments the same way (same start and end; punctuation not counted), on 1,000 sentences of each kind.

| Sentences | Short | Long |
| --- | ---: | ---: |
| News (GSD test and PUD) | <!--f:units.news.short-->94.0%<!--/f--> | <!--f:units.news.long-->89.8%<!--/f--> |
| Everyday (Tatoeba) | <!--f:units.everyday.short-->94.4%<!--/f--> | <!--f:units.everyday.long-->93.1%<!--/f--> |

## Limits of these tests

- GSD and PUD segment words as UniDic does, and Kirimoji's dictionary comes from UniDic. On KNBC, which uses a different standard, the dictionary-based packages are close together.
- The words a model keeps, and how its word classes are grouped, were decided partly by counting free text that includes Tatoeba's sentences, among them the test sentences above. The counts do not set any word's reading.
- This project wrote the numbers-and-names test and chose its words.
- Speed was measured on one computer. Ratios say more than the figures.
