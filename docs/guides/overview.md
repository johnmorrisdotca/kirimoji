---
title: "Overview"
section: tutorial
order: 1
description: "What the package does, a first example, how it compares, and where to read next."
---

Japanese is written without spaces. Search, furigana, word counts and learning tools need to know where each word
starts and how it is read. Kirimoji splits a text into its words and gives each one its reading, dictionary form and
part of speech. It needs no other package, and sends no text anywhere. The packed package has run with the same results in Node 22 and 26, Bun 1.5 and Deno 2.9, and the built files in Chromium 156, Firefox 157 and WebKit 27.2.

## Key features

- **Words, readings and dictionary forms.** 行きました is 行き, まし and た, read イキマシタ, from 行く.
- **Furigana and Latin letters** from one call: [readings and furigana](readings.md).
- **Short or long words.** 図書 and 館, or 図書館: [how long a word is](readings.md#long-words).
- **A small download.** The model with <!--f:words.m-->214,000<!--/f--> words and the code are <!--f:download.m.short-->1.5 MB<!--/f-->.
- **Offsets into your text.** Every word says where it starts and ends.

## How it compares

![Graph: how large a download each package needs.](../images/size.svg)

![Graph: word borders on the GSD test set, by package.](../images/borders.svg)

[The comparison](comparison.md) has every table, among them [the tests where other packages are
better](comparison.md#where-others-are-better).

## Read next

- [Getting started](getting-started.md)
- [How a sentence is split](how-it-works.md)
- [Moving from kuromoji](from-kuromoji.md) and [from kuroshiro](from-kuroshiro.md)
- [Limits](notes-and-limits.md)

## More text processing packages

Each one does a different job.

- [Ludishtein Match](https://johnmorrisdotca.github.io/ludishtein-match/): finds the closest word in a long list (“did you mean?”), near-duplicates, and how similar two strings are.
