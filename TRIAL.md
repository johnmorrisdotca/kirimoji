# Trial

**Verdict: build it** — for splitting with readings and dictionary forms at about 1 to 3 MB. Do not build it as a
splitter alone under 200 kB: `tiny-segmenter` (9 kB) splits better than our model of that size.

At 1.05 MB compressed it splits 92.8 to 93.7 of words right on the two test corpora (`Intl.Segmenter` 80 to 83,
`kuromoji` 92 to 93 at 17.9 MB) and reads 91 to 94 of the words written with kanji (`kuromoji` 88 to 89). Those
corpora follow UniDic's idea of a word, which favours us over IPADIC packages. On blog text cut by a third standard,
`kuromoji` is a little ahead: 78.0 against 76.5 for borders and 75.4 against 73.0 for readings. So the honest claim
is about the same quality as `kuromoji` for a seventeenth of the download, not better quality.

| Measure | The bar, written first | Result | Met |
| --- | --- | --- | --- |
| Borders | 5 points above `Intl.Segmenter` at 1 MB or less | +12.4, +10.4, +3.9 (blogs) at 1.05 MB; +4.3 at 213 kB | Yes on the two test corpora, 49 kB over the size line; no on blogs |
| Readings | within 2 points of `kuromoji` at 3 MB or less, or above it | +3.8, +5.4, -2.4 (blogs) at 1.05 MB | Yes on the two test corpora; 0.4 short on blogs |
| Speed | at most 2 times slower than the fastest JavaScript package with readings | 1.5 times as fast as `kuromoji` on long text and 1.4 on short messages; native `lindera` IPADIC is 1.13 times as fast as it on long text (MacBook figures, model `m`, "Browsers, phones and runtimes" below) | Yes |

## 1. Licences of the dictionaries (read before any code)

A dictionary is usable: **UniDic 2.1.2 (UniDic-mecab, NINJAL)**, which its users may take under GPL, LGPL or the
3-clause BSD licence. Under BSD an MIT package may carry data made from it: the package ships UniDic's copyright line,
conditions and disclaimer, and does not use the consortium's name to promote itself. No share-alike.

| Source | Terms (where read) | For an MIT package that carries the data |
| --- | --- | --- |
| UniDic 2.1.2 | GPL, LGPL or BSD, at choice (`COPYING`, `BSD` in the source archive) | Yes, under BSD, with the notice. Used. |
| IPADIC 2.7.0 | NAIST's own permissive terms plus ICOT's no-warranty terms (`COPYING`) | Yes, with both notices in every copy. Not used: UniDic's short units are the standard of the checked corpora. |
| NAIST-jdic | Not read in this trial | Unchecked. |
| Later UniDic (3.x), SudachiDict | Not read in this trial | Unchecked: read before using. |
| JMdict (in `jisho` and `kotoba`) | CC BY-SA 4.0 and the EDRDG's conditions | Allowed, but the data stays CC BY-SA, must be credited on screen and refreshed. It has no connection costs, so it cannot split text on its own. Not used. |

The corpora are only measured against and are not shipped: UD Japanese GSD (CC BY-SA 4.0), UD Japanese PUD
(CC BY-SA 3.0), KNBC 1.0 (3-clause BSD, Kyoto University). Tatoeba's Japanese sentences (CC BY 2.0 FR, 249,026)
are counted to choose the words of a small model; no sentence is shipped. The model's notice is in `NOTICE.md`.

## 2. What "better" means (written before any code)

Measured on text the dictionary builder never saw: UD Japanese GSD test (543 sentences) and UD Japanese PUD (1,000).
Choices are made on GSD dev only.

1. **Word borders** (word F1: a word counts when both its ends are right). The bar is `Intl.Segmenter("ja")`, which costs
   nothing. Worth building: at least 5 points above it at a download of 1 MB compressed or less.
2. **Readings of words written with kanji** (share of the checked words found with the same borders and the same
   reading), with **download size**. The bar is kuromoji (about 17 MB to download). Worth building: within 2 points of
   kuromoji at 3 MB compressed or less, or clearly above it at any size a page can load.
3. **Speed** (characters a second, long text, dictionary loaded) and **time to the first result**. Worth building: no
   more than 2 times slower than the fastest JavaScript package that gives readings.

Not worth building: borders within 2 points of `Intl.Segmenter` at the size a page would load, or readings that need a
download close to kuromoji's to come near it.

## 3. The rivals

Weekly downloads are npm's for 16 to 22 December 2026. "Download" is what a page would fetch, gzip: code and
dictionary. None of the READMEs gives a benchmark (searched for figures, not read in full).

| Package | Version, released | Weekly | Licence | Download | What it says it is |
| --- | --- | --- | --- | --- | --- |
| `Intl.Segmenter` (built in) | Node 26 | — | — | 0 | word borders only |
| `kuromoji` | 0.1.2, 2018 | 616,513 | Apache-2.0 | 17.9 MB | morphological analyzer (IPADIC); 41 MB unpacked |
| `@sglkc/kuromoji` | 1.1.0, 2023 | 37,260 | Apache-2.0 | 17.9 MB | the same, for browsers |
| `lindera` / `lindera-wasm` | 7.4.3, 24 December 2026 | 22,815 / 2,595 | MIT | 11.4 MB (IPADIC), 47.2 MB (UniDic) | analysis engine; dictionaries fetched apart |
| `tiny-segmenter` | 0.2.0, 2016 | 65,036 | its own (TinySegmenter's) | 9 kB | "super compact" tokenizer, borders only |
| `budoux` | 0.11.0, December 2026 | 308,220 | Apache-2.0 | 11 kB | phrases for line breaks, not words |
| `sudachi` | 0.1.5, 2021 | 318 | Apache-2.0 | 69.6 MB | Sudachi in WebAssembly |
| `mecab-wasm` | 1.0.3, 2021 | 208 | BSD-3-Clause | not measured; 57 MB unpacked | MeCab in WebAssembly, for browsers: not measured, it does not load in Node |

`kuromojin` (501,290 a week) and `kuroshiro` (44,758, furigana) sit on top of `kuromoji`, so they are not measured
apart. Outside JavaScript the names to know are MeCab, KyTea and Juman++ (C++), Vibrato, Lindera and sudachi.rs
(Rust), and fugashi, SudachiPy and Janome (Python): none was run here.

`sudachi` 0.1.5 returns nothing in two of its three modes, and its reading and dictionary-form fields are the wrong
way round; it is measured in the mode that works, with the fields read the other way.

## 4. What was built

`split(model, text)` returns each word with offsets into the original text, reading, dictionary form, part of speech
and whether the dictionary had it.

- The cheapest path through the lattice of words (Viterbi 1967), with UniDic 2.1.2's costs, which were trained as a
  conditional random field (Kudo, Yamamoto and Matsumoto 2004).
- **Small models** are our own step. The 5,981 by 5,981 matrix of connection costs is brought down to classes of
  words by weighted k-means (96 to 1,024 classes), and words are ranked by their own cost and by how often the full
  model finds them in Tatoeba's sentences.
- The word list is front coded and stored in columns; at load it becomes a trie in flat arrays (compare Aoe 1989 and
  Daciuk and others 2000, which a later version could use). Pointwise prediction (Neubig, Nakata and Mori 2011) was
  not tried. Nagata 1994 is the earlier model of this kind for Japanese.
- Half-width katakana and ASCII are looked up in their full-width forms, and offsets point back into the input.
- `test/slow.ts` prices every cut the slow way; 3,000 random dictionaries and texts agree. Offsets are tested with
  emoji, half-width katakana and full-width letters.

## 5. The comparison

Corpora: GSD test (543 sentences, 13,034 words), PUD (1,000 sentences, 28,788 words), KNBC (4,186 blog sentences,
66,922 words). Settings were chosen on GSD dev only. Another package's own dictionary decides what it calls a word:
GSD and PUD follow UniDic (ours, `lindera` UniDic, `sudachi`), KNBC follows JUMAN (nobody here), none follows IPADIC.

**Word F1** (both ends right), in percent:

| Package | Download | GSD test | PUD | KNBC blogs |
| --- | --- | --- | --- | --- |
| `sudachi` | 69.6 MB | 97.3 | 96.5 | not run |
| `lindera` UniDic | 47.2 MB | 96.9 | 96.2 | 78.2 |
| kirimoji all | 3.79 MB | 96.2 | 95.3 | 77.9 |
| kirimoji l | 3.14 MB | 96.1 | 95.2 | 77.8 |
| kirimoji m | 1.05 MB | 92.8 | 93.7 | 76.5 |
| `lindera` IPADIC | 11.4 MB | 92.4 | 94.0 | 78.1 |
| `kuromoji`, `@sglkc/kuromoji` | 17.9 MB | 92.2 | 93.2 | 78.0 |
| `tiny-segmenter` | 9 kB | 87.2 | 89.2 | 71.4 |
| kirimoji s | 213 kB | 84.7 | 87.8 | 73.5 |
| `Intl.Segmenter` | 0 | 80.4 | 83.3 | 72.6 |
| kirimoji xs | 66 kB | 60.3 | 65.7 | 54.2 |
| `budoux` (phrases, not words) | 11 kB | 4.9 | 4.4 | 11.2 |

**Readings** of words written with kanji (same borders and same reading), and **dictionary forms** of verbs,
adjectives and auxiliaries, in percent. Spellings of long vowels count as the same.

| Package | Readings GSD | PUD | KNBC | Forms GSD | PUD | KNBC |
| --- | --- | --- | --- | --- | --- | --- |
| `sudachi` | 96.4 | 96.9 | — | 99.1 | 99.5 | — |
| `lindera` UniDic | 96.2 | 96.9 | 74.9 | 99.1 | 99.5 | 46.8 |
| kirimoji all | 95.7 | 96.1 | 74.5 | 89.3 | 89.2 | 45.0 |
| kirimoji l | 95.6 | 96.1 | 74.5 | 89.1 | 89.1 | 44.8 |
| kirimoji m | 91.4 | 94.4 | 73.0 | 80.9 | 80.8 | 42.7 |
| `lindera` IPADIC | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 | 43.0 |
| `kuromoji` | 87.6 | 89.0 | 75.4 | 86.9 | 88.8 | 43.0 |
| kirimoji s | 80.8 | 86.6 | 67.9 | 65.6 | 63.1 | 38.3 |
| kirimoji xs | 25.6 | 28.3 | 25.7 | 49.3 | 53.9 | 16.6 |

Where a word is cut the same way, readings are equally good: on GSD `kuromoji` 97.3 and kirimoji m 96.9. Its lower
figure above comes from cutting words differently from the corpus. The other packages give no readings.

**Hard cases**, share of the corpus's words found (GSD test and PUD; 1,676 names, 2,662 katakana words, 865 words
after a number, 708 words UniDic 2.1.2 does not have):

| Package | Names | Katakana | After a number | Not in UniDic |
| --- | --- | --- | --- | --- |
| `sudachi` | 94.2 / 92.5 | 98.1 / 94.7 | 96.7 / 98.1 | 25.0 / 35.3 |
| `lindera` UniDic | 91.7 / 89.6 | 98.0 / 94.2 | 97.9 / 99.5 | 19.1 / 30.6 |
| kirimoji l | 91.1 / 89.6 | 97.8 / 94.1 | 97.1 / 96.1 | 15.4 / 27.6 |
| kirimoji m | 75.4 / 88.9 | 98.0 / 94.4 | 97.1 / 96.5 | 16.9 / 29.0 |
| `lindera` IPADIC | 85.9 / 92.3 | 85.6 / 90.1 | 95.0 / 94.7 | 77.2 / 89.5 |
| `kuromoji` | 83.1 / 80.8 | 82.4 / 80.1 | 95.0 / 94.7 | 75.7 / 78.8 |
| `tiny-segmenter` | 86.9 / 94.6 | 80.2 / 85.6 | 84.7 / 86.7 | 41.2 / 49.8 |
| `Intl.Segmenter` | 80.5 / 83.8 | 84.3 / 85.9 | 83.9 / 84.8 | 65.4 / 76.7 |

"Not in UniDic" is measured against our own dictionary, so it is hard on everything built from UniDic.

**Speed** on the older computer (a Mac Studio), provisional and replaced by the MacBook figures below: it had a load of 27 to 36 on 20 cores. Compare ratios only. Best of 9 turns in one
process; first result is import, dictionary load and one sentence in a new process, best of 5, from local disk.

| Package | Long text, characters/s | Short messages | First result |
| --- | --- | --- | --- |
| `Intl.Segmenter` | 4,654,000 | 3,394,000 | 10 ms |
| kirimoji xs | 1,303,000 | 1,710,000 | 6 ms |
| `budoux` | 1,030,000 | 1,150,000 | 73 ms |
| kirimoji s | 1,011,000 | 1,244,000 | 12 ms |
| `lindera` IPADIC (native) | 936,000 | 705,000 | 6 ms |
| kirimoji m | 934,000 | 1,058,000 | 31 ms |
| kirimoji l | 880,000 | 895,000 | 90 ms |
| kirimoji all | 839,000 | 887,000 | 140 ms |
| `lindera` UniDic (native) | 550,000 | 437,000 | 6 ms |
| `@sglkc/kuromoji` | 425,000 | 428,000 | 133 ms |
| `kuromoji` | 411,000 | 439,000 | 127 ms |
| `tiny-segmenter` | 408,000 | 418,000 | 2 ms |
| `sudachi` (small sample) | 13,000 | 226 | 3,082 ms |

`lindera` was timed as its native Node add-on, its sizes are of the WebAssembly build and release dictionaries; the
WebAssembly build's speed was not measured.

## 6. What we win and lose

Win: download size for a given quality with readings; faster than `kuromoji`; dictionary forms and offsets; long
katakana words.

Lose: under about 500 kB, splitting is worse than `tiny-segmenter`. Words the dictionary lacks, and names in small
models. Dictionary forms at 1 MB (80.9 against `kuromoji`'s 86.9). Everything on quality to UniDic `lindera` and
`sudachi`, at 12 to 70 times the download. First result against native `lindera`.

Untested: any browser, a phone, memory use, Bun and Deno. The 66 to 1,049 kB settings were tuned in few steps.

## 7. Next steps

1. Give each word its own correction for what its class loses. With every word, dictionary forms are 89 where the
   full matrix gives 99: on GSD dev the commonest cases are い of いる (iru, "to
   be") taken for いく (iku, "to go"), and で (de) of
   the copula だ (da, "is") taken for the particle で.
2. Count words in more text than Tatoeba's conversational sentences, and set the cuts for 300 kB and 1 MB with it;
   read the licence of a newer UniDic.
3. Try it in browsers and on a phone (load time, memory, a worker), then decide the model files' packaging.

## Step 1: the gaps to kuromoji

Three changes, each chosen on GSD dev only. The test sets were run once, with the settings already chosen.

1. **How much each context id is used is counted, not guessed.** The trial took a word's own cost as a sign of how
   common it is, and drew the classes of words from that. The ids of common function words got little weight and were
   grouped with others. The weight now comes from counting words in free text. This is the large gain: on GSD dev at
   about 1.5 MB, dictionary forms went from 80.8 to 98.4 and word F1 from 93.7 to 95.5.
2. **More free text.** 41 MB of lines from the Japanese Wikipedia beside Tatoeba's sentences. With the weights as in
   the trial, this alone moved word F1 from 92.5 to 93.7 and names from 71 to 86.
3. **A correction for each word** for what its class loses: fitted by weighted least squares and added to the word's
   own cost, so it takes no room. The gain is small (names 84.3 to 85.1, word F1 95.46 to 95.52).

The model to use is `m`: 217,000 words, 512 classes, 1,497,460 bytes to download with the code. Figures in percent,
`kuromoji` (17.9 MB) first, then `m` at 1.50 MB and `m1` at 1.09 MB:

| Line | GSD `kuromoji` | `m` | `m1` | PUD `kuromoji` | `m` | `m1` | Blogs `kuromoji` | `m` | `m1` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Word F1 | 92.2 | 96.6 | 95.3 | 93.2 | 96.0 | 95.5 | 78.0 | 77.8 | 77.0 |
| Readings | 87.6 | 95.3 | 93.4 | 89.0 | 96.6 | 95.9 | 75.4 | 74.7 | 73.9 |
| Dictionary forms | 86.9 | 97.9 | 95.8 | 88.8 | 98.5 | 97.4 | 43.0 | 46.1 | 44.6 |
| Names | 83.1 | 85.9 | 78.3 | 80.8 | 88.8 | 88.5 | — | — | — |
| Katakana words | 82.4 | 98.1 | 98.0 | 80.1 | 93.7 | 93.7 | 89.2 | 93.4 | 93.5 |
| After a number | 95.0 | 99.2 | 98.8 | 94.7 | 98.7 | 98.7 | 82.8 | 87.9 | 87.6 |
| Not in UniDic | 75.7 | 15.4 | 15.4 | 78.8 | 26.0 | 26.0 | 17.4 | 0.6 | 0.6 |

Speed of `m` on the older, busy computer: 843,000 characters a second on long text and 1,081,000 on short messages,
against 453,000 and 474,000 for `kuromoji`; first result 42 ms against 140 ms. `s` (206 kB) now splits about as well
as `tiny-segmenter` (87.8 against 87.2 on GSD, 91.0 against 89.2 on PUD), which changes the trial's finding for that
size on these two corpora.

**Not reached.**

- Blog borders: 77.8 against 78.0. The whole of UniDic (47.2 MB, `lindera`) gives 78.2.
- Blog readings: 74.7 against 75.4. The whole of UniDic gives 74.9, so no cut of this dictionary reaches the line.
- Words the dictionary lacks, though the test favours IPADIC: it counts what UniDic 2.1.2 does not have.

**A newer UniDic.** UniDic-cwj 202512 is offered under GPL 2.0, LGPL 2.1 or the modified BSD licence (NINJAL's
download page), as 2.1.2 is, so it could be used. It was not tried: it is a much larger dictionary with its own matrix.

## Step 2: everyday text

The test is `compare/everyday/`: 1,418 items used while working (`dev.tsv`) and 613 scored once at the end
(`unseen.tsv`). An item marks words with their readings; "cut" is the share cut out right, "read" the share cut out
and read right. A number with its counter, and a place with its 市 (shi, "city") or 駅 (eki, "station"), may be one
word or two.

| Kind (unseen part) | Items | kuromoji cut / read | lindera IPADIC | kirimoji m |
| --- | --- | --- | --- | --- |
| dates | 45 | 100 / 33.3 | 100 / 33.3 | 100 / 97.8 |
| counters | 145 | 95.2 / 47.6 | 95.2 / 47.6 | 95.2 / 95.2 |
| times | 12 | 66.7 / 0 | 66.7 / 0 | 100 / 100 |
| money | 23 | 100 / 4.3 | 100 / 4.3 | 100 / 100 |
| surnames | 116 | 99.1 / 95.7 | 99.1 / 95.7 | 100 / 95.7 |
| full names | 190 | 85.3 / 76.3 | 84.7 / 76.3 | 92.1 / 86.8 |
| places | 60 | 100 / 98.3 | 100 / 98.3 | 100 / 98.3 |
| stations | 52 | 100 / 92.3 | 100 / 92.3 | 100 / 90.4 |
| katakana and recent words | 50 | 88 / 88 | 88 / 88 | 86 / 86 |
| casual writing | 36 | 72.2 / 69.4 | 72.2 / 69.4 | 77.8 / 75 |
| **all** | 729 | 92.3 / 70.9 | 92.2 / 70.9 | 94.9 / 91.8 |

Read the table with care: we wrote the test, and its names come from Wikidata, as the model's name list (nanori)
does. The other packages were not built for number readings by rule.

What changed:

- Numbers and counters are read by rule (`src/numbers.ts`); the digits of a number are one word.
- 12,000 given names and 8,000 surnames from nanori are kept whatever their rank (not in the models under 100,000
  words, where they would push out ordinary words).
- A name before さん, 選手 and the like is preferred; short pieces of a katakana run are penalised.
- Long nouns written in hiragana, such as すもも (sumomo, "plum"), are ranked higher.

The 1.5 MB model is 1,489,000 bytes with its code. Against step 1 on the test corpora (borders / readings):
GSD 96.6 / 95.3 to 98.3 / 95.7, PUD 96.0 / 96.6 to 98.7 / 96.7, KNBC 77.8 / 74.7 to 78.4 / 74.9. Words the
dictionary lacks that are found: GSD 15% to 67%, PUD 26% to 80%, much of it numbers in digits, which are nearly half
of those words. The 1 MB model reads 0.35 points less of PUD than in step 1. Speed is under "Browsers, phones and runtimes".

**Where the gain in borders comes from.** Most of it is numbers: the corpora count the digits of a number as one word,
and some dictionaries give them apart. `compare/eval.mjs` therefore scores every package twice, as it answers and with
adjacent digits joined (word F1):

| Package | GSD as given | GSD digits joined | PUD as given | PUD digits joined |
| --- | --- | --- | --- | --- |
| `sudachi` | 97.3 | 99.0 | 96.5 | 98.8 |
| `lindera`, the whole of UniDic | 96.9 | 98.5 | 96.2 | 98.5 |
| kirimoji m | 98.3 | 98.3 | 98.7 | 98.7 |
| `lindera` IPADIC | 92.4 | 92.3 | 94.0 | 93.9 |
| `kuromoji` | 92.2 | 92.1 | 93.2 | 93.1 |

The lead over `kuromoji` is real. Against the whole of UniDic `kirimoji` is level, not ahead: 0.2 behind on GSD and 0.3
ahead on PUD. `sudachi` is ahead of it on both.

**Wikipedia** is worth keeping. With Aozora Bunko's public-domain works in its place, GSD dev falls from 97.7 to 96.8
in borders and from 95.0 to 93.4 in readings (93.2 with the other weight tried). With Tatoeba alone (`WIKIPEDIA=0`) they are 97.0 and 93.7, so the loss
without Wikipedia is 0.8 points of borders and 1.4 of readings.

## Browsers, phones and runtimes

Measured on an 18-core M5 Max MacBook Pro, the model and code served from the same machine (so no network time), with
`compare/platform/`. The "phone" figures are emulations on that computer, not a real phone; only Chromium can slow
its processor, and it does not slow a worker.

| Platform | First words | Longest pause, 100,000 characters at once | by sentence | with a worker |
| --- | --- | --- | --- | --- |
| Chromium 156 | 34 ms | 70 ms | 32 ms | 6 ms |
| Chromium, Pixel 7 profile, processor 4x slower | 115 ms | 271 ms | 34 ms | 5 ms |
| Firefox 157 | 52 ms | 74 ms | 22 ms | 8 ms |
| WebKit 27.2 (Safari's engine) | 40 ms | 71 ms | 17 ms | 10 ms |
| WebKit, iPhone 15 profile | 36 ms | 71 ms | 17 ms | 16 ms |

First words in Node 22: 76 ms, Node 26: 48 ms, Bun 1.5: 37 ms, Deno 2.9: 45 ms. Every one of these gives the same
words, readings and dictionary forms for 2,036 test sentences (one checksum).

- **Memory:** the model's arrays are 6.5 MB; Chromium holds 21 MB more with the model open. In Node, kirimoji m holds
  19 MB and `kuromoji` 169 MB.
- **Long text:** split it by sentence with a pause between, or in a worker.
- **`DecompressionStream`** (Chrome 80, Safari 16.4, Firefox 113, Node 18): without it `openModel` says so, and takes
  the model already decompressed. No decompressor of our own is shipped.

**How the models ship:** one module for each model, its `.bin.gz` as base64 text (`scripts/wrap-model.mjs`), opened
with `openModel`. A bundler sees an `import` and needs no setting. Served with gzip or Brotli, `models/m` is
1,493,032 or 1,478,353 bytes, the same as the file itself; unserved it is 1,973,211 bytes, which the engine must
parse. With the 10 kB of code the download is 1.5 MB. Shown working in Chromium, Firefox and WebKit with no
configuration file and no plugin: Vite 8.4 (build and dev), webpack 5.114, esbuild 0.28 (which puts the model inside
the one bundle unless `--splitting --format=esm` is given) and a page with no build and an import map. The CDN was
imitated by a local server, since nothing is published.

**Speed** on the same computer, load about 2, characters a second (best of 9 turns):

| Package | Long text | Short messages | First result |
| --- | --- | --- | --- |
| `lindera` 7.4.2 IPADIC (native) | 1,782,000 | 1,404,000 | 4 ms |
| kirimoji m | 1,574,000 | 1,471,000 | 24 ms |
| `lindera` 7.4.2 UniDic (native) | 1,043,000 | 880,000 | 4 ms |
| `kuromoji` | 1,030,000 | 1,051,000 | 75 ms |

The versions: speed was measured with `lindera` **7.4.2**, because 7.4.3 was a day old and that computer does not
install releases so new. Quality and download sizes are from 7.4.3.

One round of profiling on long text (64% of the time was in adding a word to the lattice, 9% in collecting garbage)
took `m` from 865,000 to the figure above with the same 2,036-sentence checksum. Kept: one search for the cheapest way
into all words of one class (6% faster), and the lattice in typed arrays (55% faster). Nothing tried was dropped. Not
tried: the tests of a character's kind, about 6% of the time.

## Furigana and readings

`furigana(text, words)` gives stretches of the text with the hiragana to set over them, `rubyHtml` writes them as
`<ruby>` with `<rp>` and escapes everything, and `read(text, words, script)` gives the whole text in hiragana, katakana
or Latin letters. `readings` gives the same in pieces that keep their offsets in the text.

**Which kana go where** is our own rule. The kana a word is written with are looked for in its reading, and what lies
between them belongs to the kanji between them: 食べる (taberu, "to eat") has た over 食 only. Kanji side by side are
never taken apart: 東京 (Tōkyō) and 今日 (kyō, "today") carry one reading over both. Where the written kana fit in two
ways, one reading goes over everything between the kana that are certain. A number and its counter are taken together
where the reading cannot be shared out: 一人 (hitori, "one person"), 二十歳 (hatachi, "20 years old").

Against JmdictFurigana 2.3.1 (CC BY-SA 4.0, from JMdict; used to test only, not in the package or the repository):
of its 235,438 words with kanji, 99.99% have nothing over them that the list contradicts. 27.13% have the same parts,
and 72.85% have one reading over kanji that the list takes apart. 35 differ, nearly all sayings with a comma in them or
words with カ月 (kagetsu, "months"). This tests the alignment alone: each word's own reading was given.

**Latin letters** are Hepburn as commonly written: ō and ū for long o and u (and for おう, おお, うう), えい and いい as ei
and ii, a verb's own final う kept (思う omou), は, へ, を as wa, e, o, n' before a vowel or y, tch for っ before ch. What
belongs to a verb or adjective is joined to it (tabemashita, yonda), as are a number and its counter, a suffix and a
noun of one kanji after a noun (yūbinkyoku); です, particles and 円 (en, "yen") stand apart. No long vowel crosses the
parts of a word: 湖 is mizuumi ("lake").

**Beside `kuroshiro` 1.2.0 on `kuromoji`**, both giving furigana as HTML, read back the same way. Right: the reading
over a word with kanji and no figures.

| Words | Checked | `kuroshiro` | kirimoji m |
| --- | --- | --- | --- |
| everyday test, unseen part | 533 | 84.2% | 91.9% |
| everyday test, working part | 1,326 | 83.3% | 91.5% |
| GSD test | 4,393 | 91.1% | 97.1% |
| Latin letters, 20 sentences we wrote, one rule each | 20 | 17 | 20 |

The GSD readings follow UniDic, as ours do and `kuromoji`'s do not, and we wrote the other two tests. Marked words
alone say little about whole sentences: see the next section. Speed on the MacBook, characters a second:

| Output | `kuroshiro`, long / short | kirimoji m, long / short |
| --- | --- | --- |
| ruby HTML | 693,000 / 626,000 | 975,000 / 882,000 |
| hiragana | 723,000 / 746,000 | 1,075,000 / 939,000 |
| Latin letters | 335,000 / 335,000 | 769,000 / 687,000 |

## Everyday readings and whole sentences

**The whole-sentence measure** (`compare/whole.mjs`): a sentence is right only when its whole reading in hiragana is,
marks and spaces aside. The sentences and readings are Tatoeba's Japanese transcriptions (CC BY 2.0 FR), those checked
by a named member, every eighth one; they are downloaded to test with and are in neither the package nor the
repository. The rules below were settled on the even-numbered sentences; the odd-numbered ones were not looked at.

| Sentences | Checked | `kuroshiro` | kirimoji m |
| --- | --- | --- | --- |
| unseen, without figures | 6,408 | 92.0% | 95.5% |
| unseen, all | 6,757 | 87.3% | 95.1% |
| working, without figures | 6,466 | 91.2% | 95.7% |
| working, all | 6,779 | 87.0% | 95.4% |

One limit: the words a model keeps are chosen by counting free text that includes Tatoeba's sentences, these among
them. The counts choose words, not readings. Before the changes of this section the same model read 80.1% of the
working sentences without figures, and a test of 300 everyday sentences written by someone else had us behind
`kuroshiro` (80% against 85% on those without figures), although the marked words above favoured us.

**300 everyday sentences written for this test by someone who had not seen the program**, read in hiragana, right only
when the whole sentence is. After the changes of this section, kirimoji m read 283 of the 300 right, and 249 of the 266
without figures (before them 214; `kuroshiro` 227).

What was changed, by our own rules:

- Readings are in kana spelling (つづく, おおきい, いう), not as they sound; the sound is used for Latin letters only.
- `src/everyday.ts` is the one place where an everyday reading is chosen over a formal or rarer one (私 watashi,
  日本 Nihon), and where neighbours decide (何, 中, 方, 市場, 空く and others). It has no other source than our own
  reading of the 500 commonest words with more than one reading and of the sentences that were wrong.
- Numbers, counters and dates have more rules; the forms of common verbs are ranked higher, so that fewer are missing.

A verb form the model lacks (掃い beside 掃く) takes its stem's reading from a form it has.

**Still wrong, or not decided by neighbours.** 上手 (jōzu or umai), 人気 (ninki or hitoke), 生物 (seibutsu or
namamono), 辛い (karai or tsurai, decided only by food words in the same text), 金, 間, 角 and 行った (itta or
okonatta) are chosen by a few signs and can be wrong. Names with two readings get the commoner one. Rare verbs can be
missing from the 1.5 MB model altogether and stay in kanji (俯く, 呻く, 孵る). Latin capitals (CD, UFO) are left as they are.

**The checked corpora** write the formal readings. Their reading scores are therefore given twice: as written, and
taking 私, 日本, 明日, 今日 and 他 either way, for every package alike (percent):

| Package | GSD test | PUD | KNBC blogs |
| --- | --- | --- | --- |
| `kuromoji` and `lindera` IPADIC | 87.6 / 87.7 | 89.0 / 89.2 | 75.4 / 75.6 |
| kirimoji m1 | 94.5 / 94.8 | 97.2 / 97.3 | 76.4 / 76.6 |
| kirimoji m | 96.3 / 96.5 | 98.0 / 98.1 | 77.1 / 77.3 |

Word borders of `m` are 98.2, 98.7 and 78.4 (`kuromoji` 92.2, 93.2, 78.0). The everyday test's unseen part is 94.8
cut and 91.8 read.

**Size and speed.** `m` has 214,000 words: 1,469,712 bytes, 1,498,497 with the package's code. It splits 1,133,000
characters a second on long text and 1,034,000 on short messages on the MacBook (`kuromoji` 882,000 and 916,000,
native `lindera` IPADIC 1,629,000 and 1,237,000), about 14% slower than before these rules. Browsers and runtimes
again agree on one checksum.

## Long units

`split(model, text, { units: "long" })` takes a noun's prefix and suffixes into it (図書館, 日本人, 可能性, 経済的), and a
closing noun of one kanji (洗濯機, 郵便局, 日本語). Honorifics, plurals, place endings and the prefixes of politeness and
number stay apart. Two other nouns stay two (腕 時計): no list here says which pairs are one word, or how such a pair is
voiced. The joined reading is the parts' readings one after another, which the dictionary's own readings make right for
the suffixes; a voicing that only the whole word has would be missed.

The share of `kuromoji`'s words that come out the same (`node compare/units.mjs`):

| 1,000 sentences | Short units | Long units |
| --- | ---: | ---: |
| News (UD Japanese GSD test and PUD, 22,677 words) | 93.8% | 89.7% |
| Everyday (Tatoeba, 9,921 words) | 94.4% | 93.1% |

Short units stay the default: they agree with `kuromoji` more, they are what the scoring against the hand-marked test
sets counts, and a long word can be made from short ones and not the other way round. Every comparison in this file was
measured with short units.

## Running it again

`pnpm run data`, `pnpm run build`, `pnpm run model`, `sh compare/quality.sh`, `node compare/bench.mjs` (install
`compare/` with `pnpm install --ignore-workspace --ignore-scripts`; `lindera`'s dictionaries go in `data/` from its 7.4.3 release).
The tables of sections 5 and 6 are the trial's, made before step 1. The Wikipedia dump's address points at the latest
dump, so a later run counts other text.
