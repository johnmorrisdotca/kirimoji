---
title: "ウェブページで使う"
section: how-to
order: 5
description: "CDNからのscriptタグ、バンドラー、長い文章のためのワーカー、TypeScript。"
---

## scriptタグで使う

ビルドは要りません。ブラウザーがCDNからパッケージを読み込みます。このアドレスは、npmに公開したあとで使えるようになります。0.1.0は、使うバージョンに置き換えてください。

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

フレームワーク用のアダプターは要りません。関数は文章を受け取り、文字列や普通の配列を返します。

## 長い文章

速さのテストに使ったコンピューターでは、100,000文字を一度に分けると、ページが0.1秒ほど止まります。遅い端末では、もっと長くなります。一文ずつ間を空けて分けるか、ワーカーで動かしてください。

## TypeScript

型定義はパッケージに入っています。

```ts
import { type Model, split, type Word } from "@johnmorrisdotca/kirimoji";

export const nouns = (model: Model, text: string): Word[] =>
  split(model, text, { units: "long" }).filter((word) => word.pos.startsWith("名詞"));
```

## 古いブラウザー

このコードを動かすには、Chrome・Edge 93、Firefox 92、Safari 15.4、Node 22か、それより新しいバージョンが必要です。`openModel` は `DecompressionStream` でモデルを展開します。この機能は、Firefoxでは113から、Safariでは16.4から使えます。それより古い場合は、展開済みのモデルを `openModel` に渡してください。
