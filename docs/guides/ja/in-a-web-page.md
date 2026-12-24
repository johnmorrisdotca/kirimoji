---
title: "ウェブページで使う"
section: how-to
order: 5
description: "CDNからのscriptタグ、バンドラー、長い文章のためのワーカー、TypeScript。"
---

## scriptタグで使う

ビルドは要りません。ブラウザーがCDNからパッケージを読み込みます。このアドレスは、npmに公開されたあとに使えます。

```html
<p id="out"></p>
<script type="module">
  import { openModel, rubyHtml } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kirimoji@0.1.0/dist/index.js";
  import data from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kirimoji@0.1.0/dist/models/m.js";

  const model = await openModel(data);
  document.querySelector("#out").innerHTML = rubyHtml(model, "東京へ行く");
</script>
```

## バンドラーで使う

Vite、webpack、esbuildでは設定が要らず、`import` するだけです。ページを待たせないように、モデルは最初に必要になったときに読み込みます。

```js no-check
const { openModel, split } = await import("@johnmorrisdotca/kirimoji");
const { default: data } = await import("@johnmorrisdotca/kirimoji/models/m");
const model = await openModel(data);
```

フレームワーク専用のものは要りません。関数は文章を受け取り、文字列や配列を返します。

## 長い文章

100,000字を一度に分けると、ページが0.1秒ほど止まります。一文ずつ分けて間を空けるか、ワーカーで動かします。

## TypeScript

型定義はパッケージに入っています。

```ts
import { loadModel, split, type Word } from "@johnmorrisdotca/kirimoji";

export const nouns = (model: ReturnType<typeof loadModel>, text: string): Word[] =>
  split(model, text, { units: "long" }).filter((word) => word.pos.startsWith("名詞"));
```

## 古いブラウザー

`openModel` は `DecompressionStream` でモデルを展開します（Chrome 80、Safari 16.4、Firefox 113、Node 18）。使えない場合は、展開したモデルを `openModel` に渡します。
