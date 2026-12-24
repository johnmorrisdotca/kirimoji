---
title: "Moving from kuromoji"
section: how-to
order: 7
description: "The five things people do with kuromoji, with both programs side by side."
---

The five things people do with `kuromoji`, with both programs side by side. Every example here and its output is run by
`test/guides.test.ts` against `kuromoji` 0.1.2 and this package; the lines that start `//>` are what it prints.

## Loading in Node

`kuromoji` reads a folder of dictionary files and calls you back. This package takes one model, imported like any other
module, and after that works without waiting.

```js setup no-run
import kuromoji from "kuromoji";
import { openModel, read, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

// kuromoji
const tokenizer = await new Promise((resolve, reject) => {
  kuromoji.builder({ dicPath: "node_modules/kuromoji/dict" }).build((error, built) => {
    if (error) reject(error);
    else resolve(built);
  });
});

// kirimoji
const model = await openModel(data);
```

The examples below follow on from this one.

## 1. Words

```js no-run
const text = "東京へ行きました。";
console.log(tokenizer.tokenize(text).map((token) => token.surface_form).join(" | "));
console.log(split(model, text).map((word) => word.surface).join(" | "));
//> 東京 | へ | 行き | まし | た | 。
//> 東京 | へ | 行き | まし | た | 。
```

Kirimoji's default units are shorter than `kuromoji`'s: a suffix is a word of its own. Ask for long units to have a noun's prefix and suffixes in
it, which is what a search, a word count or a look-up in a dictionary wants:

```js no-run
console.log(tokenizer.tokenize("図書館で勉強した").map((token) => token.surface_form).join(" | "));
console.log(split(model, "図書館で勉強した").map((word) => word.surface).join(" | "));
console.log(split(model, "図書館で勉強した", { units: "long" }).map((word) => word.surface).join(" | "));
//> 図書館 | で | 勉強 | し | た
//> 図書 | 館 | で | 勉強 | し | た
//> 図書館 | で | 勉強 | し | た
```

Long units do not match IPADIC's words exactly either. They take 人, 者, 性 and 的 into the word before, which `kuromoji` often leaves
apart; honorifics, plurals and place endings stay apart, and so do two nouns such as 腕 and 時計. Of 1,000 news
sentences, <!--f:units.news.short-->94.0%<!--/f--> of `kuromoji`'s words come out the same in short units and <!--f:units.news.long-->89.8%<!--/f--> in long ones; of 1,000 everyday
sentences, <!--f:units.everyday.short-->94.4%<!--/f--> and <!--f:units.everyday.long-->93.1%<!--/f-->. That is why short units are the default.

White space: `kuromoji` returns it as a token; this package does not. Each word says where it is, as
`start` and `end` (from 0, ready for `slice`); `kuromoji` gives `word_position`, the start counted from 1.

```js no-run
const spaced = "猫と 犬";
console.log(tokenizer.tokenize(spaced).map((token) => `${token.surface_form}@${token.word_position}`).join(" | "));
console.log(split(model, spaced).map((word) => `${word.surface}@${word.start}-${word.end}`).join(" | "));
//> 猫@1 | と@2 |  @3 | 犬@4
//> 猫@0-1 | と@1-2 | 犬@3-4
```

## 2. Readings

Both give a word's reading in katakana. Kirimoji gives the kana spelling; `kuromoji` also has `pronunciation`, the sound
(トーキョー), which this package does not give.

```js no-run
const sentence = "私は日本で大きい犬を飼っている。";
console.log(tokenizer.tokenize(sentence).map((token) => token.reading).join(" "));
console.log(split(model, sentence).map((word) => word.reading).join(" "));
//> ワタシ ハ ニッポン デ オオキイ イヌ ヲ カッ テ イル 。
//> ワタシ ハ ニホン デ オオキイ イヌ ヲ カッ テ イル
```

A mark has the mark itself as its reading in `kuromoji` and an empty string here. For the reading of a whole text, use
`read`, which takes the model and the text, and also reads numbers with their counters:

```js no-run
const counted = "3本の鉛筆を1人で使った。";
console.log(tokenizer.tokenize(counted).map((token) => token.reading ?? token.surface_form).join(""));
console.log(read(model, counted, { script: "katakana" }));
//> 3ホンノエンピツヲ1ニンデツカッタ。
//> サンボンノエンピツヲヒトリデツカッタ。
```

## 3. Dictionary forms

`basic_form` is `base`.

```js no-run
const past = "昨日は寒くなかったので、歩いて帰りました。";
console.log(tokenizer.tokenize(past).map((token) => token.basic_form).join(" "));
console.log(split(model, past).map((word) => word.base).join(" "));
//> 昨日 は 寒い ない た ので 、 歩く て 帰る ます た 。
//> 昨日 は 寒い ない た の だ 、 歩く て 帰る ます た 。
```

## 4. Part of speech

`kuromoji` gives IPADIC's names in `pos` and `pos_detail_1` to `pos_detail_3`. This package gives UniDic's, the first two
levels in one string.

```js no-run
const mixed = "これは静かな図書館です。";
console.log(tokenizer.tokenize(mixed).map((token) => `${token.surface_form}:${token.pos}-${token.pos_detail_1}`).join(" "));
console.log(split(model, mixed).map((word) => `${word.surface}:${word.pos}`).join(" "));
//> これ:名詞-代名詞 は:助詞-係助詞 静か:名詞-形容動詞語幹 な:助動詞-* 図書館:名詞-一般 です:助動詞-* 。:記号-句点
//> これ:代名詞 は:助詞-係助詞 静か:形状詞-一般 な:助動詞 図書:名詞-普通名詞 館:接尾辞-名詞的 です:助動詞 。:補助記号-句点
```

To keep the content words, test the start of `pos`:

```js no-run
const content = /^(名詞|動詞|形容詞|形状詞|副詞)/;
const story = "赤い花が静かに咲いた。";
console.log(tokenizer.tokenize(story).filter((t) => /^(名詞|動詞|形容詞|副詞)/.test(t.pos)).map((t) => t.basic_form).join(" "));
console.log(split(model, story).filter((word) => content.test(word.pos)).map((word) => word.base).join(" "));
//> 赤い 花 静か 咲く
//> 赤い 花 静か 咲く
```

## 5. Furigana

`kuromoji` has no furigana: people add `kuroshiro` (see [Moving from kuroshiro](from-kuroshiro.md)) or set the reading of
each token over it, kana and all. Here `rubyHtml` puts readings over the kanji only, and `furigana` gives the same as
parts to draw yourself.

```js no-run
const shop = "食べ物を買う";
console.log(tokenizer.tokenize(shop).map((token) => `${token.surface_form}(${token.reading})`).join(""));
console.log(rubyHtml(model, shop));
//> 食べ物(タベモノ)を(ヲ)買う(カウ)
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
```

## Loading in a browser

`kuromoji` loads its script and then fetches twelve dictionary files from the folder you name:

```html kuromoji
<script src="/node_modules/kuromoji/build/kuromoji.js"></script>
<script type="module">
  kuromoji.builder({ dicPath: "/node_modules/kuromoji/dict/" }).build((error, tokenizer) => {
    document.body.textContent = tokenizer.tokenize("東京へ行く").map((token) => token.surface_form).join(" | ");
  });
</script>
```

This package is made of ES modules. With a bundler the `import` lines above are all there is to do. Without one, an
import map says where the package is:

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
  import { openModel, split } from "@johnmorrisdotca/kirimoji";
  import data from "@johnmorrisdotca/kirimoji/models/m";

  const model = await openModel(data);
  document.body.textContent = split(model, "東京へ行く").map((word) => word.surface).join(" | ");
</script>
```

Both pages show `東京 | へ | 行く` (checked by `test/browser-guides.mjs`). The package is not on npm yet, so these
addresses are those of a local copy.

## Fields

| `kuromoji` token | kirimoji `Word` | Note |
| --- | --- | --- |
| `surface_form` | `surface` | |
| `reading` | `reading` | Katakana. Empty here for marks and Latin letters. |
| `pronunciation` | none | For the sound, `read(model, text, { script: "latin" })` writes it in Latin letters. |
| `basic_form` | `base` | The surface itself where there is nothing else, not `*`. |
| `pos`, `pos_detail_1` | `pos` | UniDic's names, joined with `-`. |
| `pos_detail_2`, `pos_detail_3` | none | |
| `conjugated_type`, `conjugated_form` | none | Not kept in the model. |
| `word_type` | `known` | `false` where the dictionary has no such word. |
| `word_position` | `start`, `end` | From 0, and with the end. |
| `word_id` | none | |

## Parts of speech

| IPADIC (`kuromoji`) | UniDic (here) |
| --- | --- |
| 名詞-一般, 名詞-サ変接続 | 名詞-普通名詞 |
| 名詞-固有名詞 | 名詞-固有名詞 |
| 名詞-数 | 名詞-数詞 |
| 名詞-代名詞 | 代名詞 |
| 名詞-形容動詞語幹 | 形状詞-一般 |
| 名詞-接尾, 動詞-接尾 | 接尾辞-名詞的, 接尾辞-動詞的 |
| 接頭詞 | 接頭辞 |
| 動詞-自立, 動詞-非自立 | 動詞-一般, 動詞-非自立可能 |
| 形容詞-自立, 形容詞-非自立 | 形容詞-一般, 形容詞-非自立可能 |
| 助詞-格助詞 (and の as 連体化) | 助詞-格助詞 |
| 助詞-係助詞, 助詞-接続助詞, 助詞-終助詞 | the same |
| 助詞-副助詞 | 助詞-副助詞 |
| 助動詞 | 助動詞 |
| 副詞, 連体詞, 接続詞 | the same |
| 感動詞, フィラー | 感動詞-一般, 感動詞-フィラー |
| 記号 | 補助記号, 記号 |

The two dictionaries cut and name words by different rules, so the table is a guide, not an exact mapping.

## What is different or missing

- **Words are shorter unless you ask.** 図書館 is 図書 and 館; with `{ units: "long" }` it is one word.
- **No pronunciation, conjugation type or conjugation form.** If you need them, stay with `kuromoji`.
- **No user dictionary.** You cannot add your own words.
- **Some words are read and cut differently.** Everyday readings are chosen (私 is ワタシ), a few by their neighbours.
- **The model holds <!--f:words.m-->214,000<!--/f--> words.** A rare word may be missing, and then has no reading.
- **Numbers** written in digits are one word and are read by rule.
