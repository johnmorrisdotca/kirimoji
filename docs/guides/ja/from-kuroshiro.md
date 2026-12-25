---
title: "kuroshiroからの移行"
section: how-to
order: 8
description: "kuroshiroの変換を、二つのプログラムを並べて示します。"
---

`kuroshiro` は、`kuromoji` などの解析器を使って、日本語をかな、ローマ字、ふりがなに変えます。このパッケージは解析と変換の両方をします。例と出力はすべて `test/guides.test.ts` が `kuroshiro` 1.2.0 と `kuroshiro-analyzer-kuromoji` 1.1.0、このパッケージで実行して確かめます。`//>` で始まる行が出力です。

## Nodeで読み込む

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

`kuroshiro` の変換はすべて非同期です。このパッケージで非同期なのは、読み込みだけです。`read`、`readings`、`furigana`、`rubyHtml` は、モデルと文章を受け取り、結果をそのまま返します。

## ひらがなとカタカナ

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

## ローマ字

`to: "romaji"` は `"latin"` にあたります。つねにヘボン式で、単語ごとに空白を入れます。動詞に続く部分はつなげます。

```js no-run
const trip = "友達と京都へ行きました。";
console.log(await kuroshiro.convert(trip, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" }));
console.log(read(model, trip, { script: "latin" }));
//> tomodachi to kyōto e iki mashi ta .
//> tomodachi to kyōto e ikimashita.
```

## ふりがな

`mode: "furigana"` は `rubyHtml(model, text)` にあたります。同じ `<ruby>` と `<rp>` の要素で、エスケープしてあります。

```js no-run
const sign = "食べ物を買う";
console.log(await kuroshiro.convert(sign, { to: "hiragana", mode: "furigana" }));
console.log(rubyHtml(model, sign));
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
//> <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べ<ruby>物<rp>(</rp><rt>もの</rt><rp>)</rp></ruby>を<ruby>買<rp>(</rp><rt>か</rt><rp>)</rp></ruby>う
```

`furigana` は、文章の中の位置が付いた部品も返すので、好きなように描けます。読みをかっこに入れる `mode: "okurigana"` も同じようにできます。

```js no-run
const note = "食べ物を買う";
console.log(await kuroshiro.convert(note, { to: "hiragana", mode: "okurigana" }));
const parts = furigana(model, note);
console.log(parts.map((part) => (part.reading ? `${part.text}(${part.reading})` : part.text)).join(""));
//> 食(た)べ物(もの)を買(か)う
//> 食(た)べ物(もの)を買(か)う
```

## 単語の間の空白

`mode: "spaced"` は `readings` にあたります。単語ごとの読みを、位置と一緒に返します。

```js no-run
const short = "雨が降っています";
console.log(await kuroshiro.convert(short, { to: "hiragana", mode: "spaced" }));
console.log(readings(model, short, { script: "hiragana" }).map((piece) => piece.text).join(" "));
//> あめ が ふって い ます
//> あめ が ふっ て い ます
```

## ブラウザーで読み込む

`kuroshiro` には、本体のスクリプト、解析器のスクリプト、`kuromoji` の辞書フォルダーが必要です。

```html kuroshiro
<script src="/node_modules/kuroshiro/dist/kuroshiro.min.js"></script>
<script src="/node_modules/kuroshiro-analyzer-kuromoji/dist/kuroshiro-analyzer-kuromoji.min.js"></script>
<script type="module">
  const kuroshiro = new (window.Kuroshiro.default ?? window.Kuroshiro)();
  await kuroshiro.init(new KuromojiAnalyzer({ dictPath: "/node_modules/kuromoji/dict/" }));
  document.body.textContent = await kuroshiro.convert("東京へ行く", { to: "hiragana" });
</script>
```

このパッケージに必要なのは、import mapかバンドラーだけです。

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

どちらのページも `とうきょうへいく` と表示します（`test/browser-guides.mjs` で確認しています）。例のアドレスは、パッケージをコピーして自分のサーバーに置いた場合のものです。

## オプションの対応

| `kuroshiro` | このパッケージ |
| --- | --- |
| `to: "hiragana"`、`"katakana"` | `read` と `readings` のオプションの `script`（`{ script: "katakana" }`）。指定しなければひらがなです |
| `to: "romaji"` | `"latin"` |
| `mode: "normal"` | `read` |
| `mode: "spaced"` | `readings` |
| `mode: "furigana"` | `rubyHtml` |
| `mode: "okurigana"` | `furigana` の部品を好きな形で書きます |
| `romajiSystem: "nippon"`、`"passport"` | ありません。ヘボン式だけです |
| `delimiter_start`、`delimiter_end` | 不要です。かっこは自分で書きます |
| `Kuroshiro.Util`（`isKanji`、`kanaToRomaji` など） | ありません |

## 違うところ、ないもの

- **ヘボン式だけです。** 日本式とパスポート式はありません。
- **文字の判定やかなの変換だけをする補助関数はありません。**
- **ほかの解析器は使えません。** 分割はこのパッケージ独自のものです。
- **読みが違う箇所があります。** 多くは、一方が改まった読みを、もう一方がふだんの読みを選ぶ場合です。
- **文章中のアルファベット**（CD、UFOなど）はそのままです。
