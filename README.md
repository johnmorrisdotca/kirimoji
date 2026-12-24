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

## Readings

Readings are in kana spelling (つづく, おおきい), and the everyday one is chosen where a dictionary's standard one is
formal: 私 is わたし, 日本 にほん. A few words are decided by their neighbours (何人, 市場で), by rules that can be wrong.

## Results so far

The model to use is 1.5 MB with the code. On 6,408 everyday sentences from Tatoeba that were not looked at while
working, it reads the whole sentence right in 95.5%, and `kuroshiro` (on `kuromoji`, 17.9 MB) in 92.0%. On two checked
corpora it is ahead of `kuromoji` on word borders, readings and dictionary forms; on blog text the two are close. The
corpora follow UniDic's idea of a word, which favours this package. The tables and their limits are in `TRIAL.md`.

## What it does not do

No translation or meanings, no line breaking, no furigana layout. It does not guess the reading of a word the
dictionary does not have.

## The name

*Kirimoji* (切り文字) is Japanese for cut letters: *kiri*, cut, and *moji*, letters. The word is best known for the
cut-out letters on shop signs. Here a text is cut into its words. The name is also a nod to `kuromoji`, the package
that most JavaScript programs use for this. The two have no connection, and no code or data of `kuromoji` is used.

Code: MIT. Model files carry UniDic's notice (`NOTICE.md`).
