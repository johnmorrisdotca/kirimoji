---
title: "In a web page"
section: how-to
order: 5
description: "A script tag from a CDN, a bundler, a worker for long text, and TypeScript."
---

## With a script tag

No build step: the browser loads the package from a CDN. The addresses will work once the package is on npm; replace 0.1.0 with the version you use.

```html
<p id="out"></p>
<script type="module">
  import { openModel, rubyHtml } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kirimoji@0.1.0/dist/index.js";
  import data from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kirimoji@0.1.0/dist/models/m.js";

  const model = await openModel(data);
  document.querySelector("#out").innerHTML = rubyHtml(model, "東京へ行く");
</script>
```

## With a bundler

Vite, webpack and esbuild need no setting: `import` is all there is. Load the model when it is first wanted, so that the
page does not wait for it:

```js no-check
const { openModel, split } = await import("@johnmorrisdotca/kirimoji");
const { default: data } = await import("@johnmorrisdotca/kirimoji/models/m");
const model = await openModel(data);
```

No framework adapter is needed: the functions take text and return strings and plain arrays.

## Long text

Splitting 100,000 characters at once blocks the page for about a tenth of a second on the computer used for the speed
tests, and for longer on slower devices. Split sentence by sentence with a
pause between, or run the package in a worker.

## TypeScript

The package carries its types.

```ts
import { type Model, split, type Word } from "@johnmorrisdotca/kirimoji";

export const nouns = (model: Model, text: string): Word[] =>
  split(model, text, { units: "long" }).filter((word) => word.pos.startsWith("名詞"));
```

## Older browsers

The code needs Chrome or Edge 93, Firefox 92, Safari 15.4 or Node 22, or newer. `openModel` unpacks the model with
`DecompressionStream`, which Firefox has from 113 and Safari from 16.4. Before those, give `openModel` the model already
unpacked.
