# Trial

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
(CC BY-SA 3.0), KNBC 1.0 (3-clause BSD, Kyoto University).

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
