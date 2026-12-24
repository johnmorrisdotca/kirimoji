---
title: "Getting started"
section: tutorial
order: 2
description: "Install it, open a model, split a sentence and read it."
---

## Install

The package is not on npm yet. When it is:

```sh
npm install @johnmorrisdotca/kirimoji
```

## A first example

A model is the dictionary. It is imported like any other module and opened once; after that every call answers at once.

```js
import { openModel, read, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);

for (const word of split(model, "東京に行った")) console.log(word.surface, word.reading, word.base);
console.log(read(model, "東京に行った", "hiragana"));
console.log(read(model, "東京に行った", "latin"));
//> 東京 トウキョウ 東京
//> に ニ に
//> 行っ イッ 行く
//> た タ た
//> とうきょうにいった
//> tōkyō ni itta
```

## What a word holds

| Field | Meaning |
| --- | --- |
| `surface` | The word as it is written in the text. |
| `start`, `end` | Where it stands, so that `text.slice(start, end)` is `surface`. |
| `reading` | In katakana. Empty for marks, Latin letters and words the dictionary lacks and cannot be read. |
| `base` | The dictionary form: 行っ gives 行く. |
| `pos` | The part of speech, as the UniDic dictionary names it. `posName(pos)` gives the English name: noun, particle, verb. |
| `known` | `false` when the dictionary has no such word. |

## Choosing a model

| Model | Words | Download with the code | Use it when |
| --- | ---: | ---: | --- |
| `models/m` | 214,000 | 1.50 MB | As a rule. |
| `models/m1` | 150,000 | 1.13 MB | The download matters more than rare words and names. |
| `models/s` | 30,000 | 233 kB | Very small, for rough splitting: see [the comparison](comparison.md). |
