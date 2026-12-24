---
title: "Moving from kuroshiro"
section: how-to
order: 8
description: "kuroshiro's conversions, with both programs side by side."
---

`kuroshiro` turns Japanese text into kana, Latin letters or furigana, with an analyzer such as `kuromoji` under it. This
package does both parts. Every example here and its output is run by `test/guides.test.ts` against `kuroshiro` 1.2.0
with `kuroshiro-analyzer-kuromoji` 1.1.0 and this package; the lines that start `//>` are what it prints.

## Loading in Node

```js setup no-run
import Kuroshiro from "kuroshiro";
import KuromojiAnalyzer from "kuroshiro-analyzer-kuromoji";
import { furigana, openModel, read, readings, rubyHtml } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

// kuroshiro
const kuroshiro = new (Kuroshiro.default ?? Kuroshiro)();
await kuroshiro.init(new KuromojiAnalyzer());

// kirimoji
const model = await openModel(data);
```

Every `kuroshiro` conversion is asynchronous. Here only loading is: `read`, `readings`, `furigana` and `rubyHtml`
return their result directly, each from the model and the text.

## Hiragana and katakana

```js no-run
const text = "東京へ行きました。";
console.log(await kuroshiro.convert(text, { to: "hiragana" }));
console.log(read(model, text, { script: "hiragana" }));
console.log(await kuroshiro.convert(text, { to: "katakana" }));
console.log(read(model, text, { script: "katakana" }));
//> とうきょうへいきました。
//> とうきょうへいきました。
//> トウキョウヘイキマシタ。
//> トウキョウヘイキマシタ。
```

## Latin letters

`to: "romaji"` is `"latin"`, always in Hepburn and always spaced by words. What belongs to a verb stays with it.

```js no-run
const trip = "友達と京都へ行きました。";
console.log(await kuroshiro.convert(trip, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" }));
console.log(read(model, trip, { script: "latin" }));
//> tomodachi to kyōto e iki mashi ta .
//> tomodachi to kyōto e ikimashita.
```

## Furigana

`mode: "furigana"` is `rubyHtml(model, text)`, with the same `<ruby>` and `<rp>` elements, escaped.

```js no-run
const sign = "食べ物を買う";
console.log(await kuroshiro.convert(sign, { to: "hiragana", mode: "furigana" }));
console.log(rubyHtml(model, sign));
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
```

`furigana` also gives the parts themselves, with their places in the text, to draw as you like. That covers
`mode: "okurigana"`, the reading in brackets:

```js no-run
const note = "食べ物を買う";
console.log(await kuroshiro.convert(note, { to: "hiragana", mode: "okurigana" }));
const parts = furigana(model, note);
console.log(parts.map((part) => (part.reading ? `${part.text}(${part.reading})` : part.text)).join(""));
//> 食(た)べ物(もの)を買(か)う
//> 食(た)べ物(もの)を買(か)う
```

## Spaces between words

`mode: "spaced"` is `readings`, which gives each word's reading with its place:

```js no-run
const short = "雨が降っています";
console.log(await kuroshiro.convert(short, { to: "hiragana", mode: "spaced" }));
console.log(readings(model, short, { script: "hiragana" }).map((piece) => piece.text).join(" "));
//> あめ が ふって い ます
//> あめ が ふっ て い ます
```

## Loading in a browser

`kuroshiro` needs its own script, the analyzer's script and `kuromoji`'s dictionary folder:

```html kuroshiro
<script src="/node_modules/kuroshiro/dist/kuroshiro.min.js"></script>
<script src="/node_modules/kuroshiro-analyzer-kuromoji/dist/kuroshiro-analyzer-kuromoji.min.js"></script>
<script type="module">
  const kuroshiro = new (window.Kuroshiro.default ?? window.Kuroshiro)();
  await kuroshiro.init(new KuromojiAnalyzer({ dictPath: "/node_modules/kuromoji/dict/" }));
  document.body.textContent = await kuroshiro.convert("東京へ行く", { to: "hiragana" });
</script>
```

This package needs an import map, or a bundler and nothing else:

```html kirimoji
<script type="importmap">
  {
    "imports": {
      "@johnmorrisdotca/kirimoji": "/dist/index.js",
      "@johnmorrisdotca/kirimoji/models/m": "/dist/models/m.js"
    }
  }
</script>
<script type="module">
  import { openModel, read } from "@johnmorrisdotca/kirimoji";
  import data from "@johnmorrisdotca/kirimoji/models/m";

  const model = await openModel(data);
  document.body.textContent = read(model, "東京へ行く", { script: "hiragana" });
</script>
```

Both pages show `とうきょうへいく` (checked by `test/browser-guides.mjs`). The package is not on npm yet, so these
addresses are those of a local copy.

## Options

| `kuroshiro` | Here |
| --- | --- |
| `to: "hiragana"`, `"katakana"` | `script` in the options of `read` or `readings`: `{ script: "katakana" }`. Hiragana is the default |
| `to: "romaji"` | `"latin"` |
| `mode: "normal"` | `read` |
| `mode: "spaced"` | `readings` |
| `mode: "furigana"` | `rubyHtml` |
| `mode: "okurigana"` | the parts of `furigana`, written as you like |
| `romajiSystem: "nippon"`, `"passport"` | not offered: Hepburn only |
| `delimiter_start`, `delimiter_end` | not needed: you write the brackets |
| `Kuroshiro.Util` (`isKanji`, `kanaToRomaji` and others) | not offered |

## What is different or missing

- **Hepburn only.** No Nippon-shiki and no passport spelling.
- **No helper functions** for testing characters or converting kana on their own.
- **No other analyzer.** The splitting is this package's own.
- **Readings differ in places**, mostly where one program picks the formal reading and the other the everyday one.
- **Latin letters in the text** stay as written here (CD, UFO).
