---
title: "Readings and furigana"
section: how-to
order: 4
description: "Read a text in hiragana, katakana or Latin letters, set furigana over its kanji, and ask for long words."
---

Every function here takes the model and the text. If you already have the words from `split`, give the text and the
words instead; words of another text are refused with an error.

```js
import { furigana, openModel, read, readings, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);

console.log(read(model, "東京へ行きました。"));
console.log(read(model, "東京へ行きました。", { script: "katakana" }));
console.log(read(model, "東京へ行きました。", { script: "latin" }));
console.log(rubyHtml(model, "食べる"));
console.log(furigana(model, "食べる").map((part) => [part.text, part.reading ?? "-"].join(":")).join(" "));
console.log(readings(model, "雨が降る", { script: "hiragana" }).map((piece) => piece.text).join(" "));
//> とうきょうへいきました。
//> トウキョウヘイキマシタ。
//> tōkyō e ikimashita.
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べる
//> 食:た べる:-
//> あめ が ふる
```

`rubyHtml` escapes the text and the readings, so markup in what somebody typed is shown and never run.

## Latin letters

Hepburn: long o and u carry a mark (ō, ū), えい and いい are ei and ii, は, へ and を as particles are wa, e and o, and ん
before a vowel or y is n'. What belongs to a verb is joined to it (tabemashita); particles and です stand apart.

## Long words

The dictionary's words are short: 図書館 is 図書 and 館. For a search, a word count or a look-up, ask for long words:

```js
import { openModel, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);
const text = "大学生が図書館で経済的な本を読む";

console.log(split(model, text).map((word) => word.surface).join(" | "));
console.log(split(model, text, { units: "long" }).map((word) => word.surface).join(" | "));
//> 大学 | 生 | が | 図書 | 館 | で | 経済 | 的 | な | 本 | を | 読む
//> 大学生 | が | 図書館 | で | 経済的 | な | 本 | を | 読む
```

A long word takes a noun's prefix and suffixes, and a closing noun of one kanji (洗濯機, 郵便局, 日本語). Honorifics (さん),
plurals (たち), place endings (東京 都) and polite prefixes (お 茶) stay apart. Two other nouns stay two (腕 時計),
because nothing in the package says which pairs are one word.
