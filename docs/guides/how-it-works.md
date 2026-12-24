---
title: "How a sentence is split"
section: explanation
order: 3
description: "The dictionary words at every position, their costs, the cheapest way through, and what is done afterwards."
---

Take the sentence 東京都に住む (*Tōkyō-to ni sumu*, "I live in Tokyo").

## 1. Every word that could start at every place

The dictionary is asked, at each character, which words begin there. Several do, and they overlap:

| Starts at | Words the dictionary has there |
| --- | --- |
| 東 | 東 (*higashi*, east), 東京 (*Tōkyō*) |
| 京 | 京 (*kyō*, capital), 京都 (*Kyōto*) |
| 都 | 都 (*to*, metropolis) |
| に | に (the particle "in", and other words written the same) |
| 住 | 住, 住む (*sumu*, to live) |

So 東京都 can be cut as 東京 + 都 or as 東 + 京都. Both are made of real words.

`wordsAt(model, text, start)` gives the dictionary words that start at one place, with their costs.

## 2. Costs

Each word has a cost: the commoner it is, the less it costs. Each pair of neighbours has a cost too: how likely a word
of one kind is to follow a word of the other. The costs come from the UniDic dictionary.

| Cut | Word costs | Sum |
| --- | --- | ---: |
| 東京 + 都 | <!--f:cost.東京-->2,816<!--/f--> + <!--f:cost.都-->2,944<!--/f--> | <!--f:cost.東京+都-->5,760<!--/f--> |
| 東 + 京都 | <!--f:cost.東-->4,672<!--/f--> + <!--f:cost.京都-->5,312<!--/f--> | <!--f:cost.東+京都-->9,984<!--/f--> |

The costs of the neighbouring pairs are added to these sums. Trying every whole cut of a long sentence would take far
too long, so the method of Viterbi (1967) is used: going from left to right, only the cheapest way to reach each word
is kept. The cheapest way to the end of the sentence is the answer: 東京, 都, に, 住む.

## 3. Words the dictionary lacks

A run of katakana, Latin letters or figures that is in no dictionary is offered as a word of its own, with a cost by
its kind of character. It takes part in the same search. Such a word has `known: false`.

## 4. After the search

The cheapest cut uses the dictionary's readings, which are not always what a person says. A few rules of our own run
over the words:

- **Numbers and counters.** 3本 is read さんぼん, 1人 ひとり, 20日 はつか.
- **Everyday readings.** 私 is わたし and 日本 にほん. Some words are decided by their neighbours: 中 in 世界中 is
  じゅう, in 会議中 it is ちゅう.
- **A missing verb form.** When the model has 掃く but not 掃い, the kanji is read as in the form it has.
- **Long words**, when asked: 図書 and 館 become 図書館.

These rules can be wrong. [Limits](notes-and-limits.md) lists what is known.

## Where this comes from

A. J. Viterbi, "Error bounds for convolutional codes and an asymptotically optimum decoding algorithm", *IEEE
Transactions on Information Theory* 13(2), 1967. The dictionary and its costs are UniDic-mecab 2.1.2 (BSD licence);
how it is made small is this package's own work.
