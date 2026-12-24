# Kirimoji 切り文字

Japanese has no spaces, so search, furigana, line breaks and learning tools need to know where each word starts and
how it is read. This splits Japanese text into words with their readings and dictionary forms. A trial: not
published.

```sh
pnpm install && pnpm run data && pnpm run build && pnpm run model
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

Furigana and readings of a whole text:

```js
import { furigana, read, rubyHtml } from "@johnmorrisdotca/kirimoji";

const text = "東京へ行きました。";
const words = split(model, text);
rubyHtml(furigana(text, words)); // <ruby>東京<rp>(</rp><rt>とうきょう</rt><rp>)</rp></ruby>へ… (HTML, escaped)
read(text, words, "hiragana"); // とうきょうへいきました。
read(text, words, "latin"); // tōkyō e ikimashita.   ("I went to Tokyo.")
```

## Results so far

A 1.50 MB model is ahead of `kuromoji` (17.9 MB) on word borders, readings and dictionary forms on two checked
corpora, and about twice as fast. On blog text it is slightly behind on borders (77.8 against 78.0) and readings
(74.7 against 75.4). The corpora follow UniDic's idea of a word, which favours this package over `kuromoji`. The
tables and their limits are in `TRIAL.md`.

## What it does not do

No translation or meanings, no line breaking, no furigana layout. It does not guess the reading of a word the
dictionary does not have. It has not been tried in a browser.

## The name

*Kirimoji* (切り文字) is Japanese for cut letters: *kiri*, cut, and *moji*, letters. The word is best known for the
cut-out letters on shop signs. Here a text is cut into its words. The name is also a nod to `kuromoji`, the package
that most JavaScript programs use for this. The two have no connection, and no code or data of `kuromoji` is used.

Code: MIT. Model files carry UniDic's notice (`NOTICE.md`).
