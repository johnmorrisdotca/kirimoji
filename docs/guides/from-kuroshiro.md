# Moving from kuroshiro

`kuroshiro` turns Japanese text into kana, Latin letters or furigana, with an analyzer such as `kuromoji` under it. This
package does both parts. Every example here and its output is run by `test/guides.test.ts` against `kuroshiro` 1.2.0
with `kuroshiro-analyzer-kuromoji` 1.1.0 and this package; the lines that start `//>` are what it prints.

## Loading in Node

```js setup
import Kuroshiro from "kuroshiro";
import KuromojiAnalyzer from "kuroshiro-analyzer-kuromoji";
import { furigana, openModel, read, readings, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

// kuroshiro
const kuroshiro = new (Kuroshiro.default ?? Kuroshiro)();
await kuroshiro.init(new KuromojiAnalyzer());

// kirimoji
const model = await openModel(data);
```

`kuroshiro` waits for every conversion. Here only the loading waits: `split` and `read` answer at once.

## Hiragana and katakana

```js
const text = "東京へ行きました。";
console.log(await kuroshiro.convert(text, { to: "hiragana" }));
console.log(read(text, split(model, text), "hiragana"));
console.log(await kuroshiro.convert(text, { to: "katakana" }));
console.log(read(text, split(model, text), "katakana"));
//> とうきょうへいきました。
//> とうきょうへいきました。
//> トウキョウヘイキマシタ。
//> トウキョウヘイキマシタ。
```

## Latin letters

`to: "romaji"` is `"latin"`, always in Hepburn and always spaced by words. What belongs to a verb stays with it.

```js
const trip = "友達と京都へ行きました。";
console.log(await kuroshiro.convert(trip, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" }));
console.log(read(trip, split(model, trip), "latin"));
//> tomodachi to kyōto e iki mashi ta .
//> tomodachi to kyōto e ikimashita.
```

## Furigana

`mode: "furigana"` is `rubyHtml(furigana(text, words))`, with the same `<ruby>` and `<rp>` elements, escaped.

```js
const sign = "食べ物を買う";
console.log(await kuroshiro.convert(sign, { to: "hiragana", mode: "furigana" }));
console.log(rubyHtml(furigana(sign, split(model, sign))));
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
```

`furigana` also gives the parts themselves, with their places in the text, to draw as you like. That covers
`mode: "okurigana"`, the reading in brackets:

```js
const note = "食べ物を買う";
console.log(await kuroshiro.convert(note, { to: "hiragana", mode: "okurigana" }));
const parts = furigana(note, split(model, note));
console.log(parts.map((part) => (part.reading ? `${part.text}(${part.reading})` : part.text)).join(""));
//> 食(た)べ物(もの)を買(か)う
//> 食(た)べ物(もの)を買(か)う
```

## Spaces between words

`mode: "spaced"` is `readings`, which gives each word's reading with its place:

```js
const short = "雨が降っています";
console.log(await kuroshiro.convert(short, { to: "hiragana", mode: "spaced" }));
console.log(readings(short, split(model, short), "hiragana").map((piece) => piece.text).join(" "));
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
  import { openModel, read, split } from "@johnmorrisdotca/kirimoji";
  import data from "@johnmorrisdotca/kirimoji/models/m";

  const model = await openModel(data);
  document.body.textContent = read("東京へ行く", split(model, "東京へ行く"), "hiragana");
</script>
```

Both pages show `とうきょうへいく` (checked by `test/browser-guides.mjs`). The package is not on npm yet, so these
addresses are those of a local copy.

## Options

| `kuroshiro` | Here |
| --- | --- |
| `to: "hiragana"`, `"katakana"` | the third argument of `read` or `readings` |
| `to: "romaji"` | `"latin"` |
| `mode: "normal"` | `read` |
| `mode: "spaced"` | `readings` |
| `mode: "furigana"` | `rubyHtml(furigana(text, words))` |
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
