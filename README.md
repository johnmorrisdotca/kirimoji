# Kiriwake 切り分け

Japanese has no spaces, so search, furigana, line breaks and learning tools need to know where each word starts and
how it is read. This splits Japanese text into words with their readings and dictionary forms. A trial: not
published.

```sh
npm run data && npm run build && npm run model
node example.mjs
```

```js
// example.mjs
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { loadModel, split } from "./dist/index.js";

const model = loadModel(gunzipSync(readFileSync("models/m.bin.gz")));
for (const word of split(model, "東京に行った")) console.log(word.surface, word.reading, word.base);
// 東京 トウキョウ 東京   (Tōkyō, "Tokyo")
// に ニ に               (ni, "to")
// 行っ イッ 行く         (it-, from iku, "to go")
// た タ た               (ta, past tense)
```

## Results so far

A 1.05 MB model splits about as well as `kuromoji` (17.9 MB) and is about twice as fast; on blog text `kuromoji` is
a little ahead. Under 500 kB, `tiny-segmenter` splits better. The tables and their limits are in `TRIAL.md`.

## What it does not do

No translation or meanings, no line breaking, no furigana layout. It does not guess the reading of a word the
dictionary does not have. It has not been tried in a browser.

## The name

*Kiriwake* (切り分け) is Japanese for cutting something into portions, the way a cake is cut to be shared. Here a
sentence is cut into its words. Developers in Japan also use the word for narrowing down the cause of a fault; this
package has nothing to do with that.

Code: MIT. Model files carry UniDic's notice (`NOTICE.md`).
