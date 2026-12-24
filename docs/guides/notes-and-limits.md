---
title: "Limits"
section: explanation
order: 9
description: "What it does not do, and where it is known to be wrong."
---

## What it does not do

No translation and no meanings, no line breaking, no layout of furigana. It takes no word list of your own.

## Where it can be wrong

- **Words with more than one reading.** 上手 (*jōzu* or *umai*), 人気 (*ninki* or *hitoke*), 生物 (*seibutsu* or
  *namamono*), 辛い (*karai* or *tsurai*), 金, 間, 角 and 行った (*itta* or *okonatta*) are chosen by simple rules that look at nearby
  words, and can be wrong.
- **Names** with two readings get the commoner one.
- **Rare words** can be missing from the model, and then stay in kanji: 俯く, 呻く and 孵る are three.
- **Unknown words** (not in the dictionary) are guesses (`known: false`). Newer words and names are a weak point: 推し活 comes
  out as 推し and 活, the given name 玄師 as 玄 and 師, and 映え is read はえ where ばえ is meant. See
  [the comparison](comparison.md#where-others-are-better).
- **Long words** join only what is described in [readings](readings.md#long-words). A sound that becomes voiced only in the
  compound (か to が, for example) is missed.
- **Latin letters in the text**, such as CD and UFO, are left as they are.

## Text

Offsets count UTF-16 units, as `String.prototype.slice` does. White space separates words and is not returned as one.

## Licences

The code is MIT. A model holds words and costs from UniDic-mecab 2.1.2, taken under its BSD licence; its notice is in
`NOTICE.md` and travels with the model.
