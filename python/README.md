# Kirimoji 切り文字 — Python

Japanese words: splits Japanese text into words and gives each word's reading, dictionary form and part of speech, plus furigana and Latin letters. A download of about 3 MB with three models inside, no other packages, and nothing is sent anywhere.

日本語の文章を単語に分け、単語ごとの読み、辞書形、品詞を調べます。ふりがなとローマ字も出せます。ダウンロードは約3 MBで、3つのモデルが入っています。ほかのパッケージは要りません。文章はどこにも送りません。

## Install / インストール

```
pip install kirimoji
```

Python 3.10 or later. The work is done by the Rust version of Kirimoji, so there is nothing to compile where a wheel is provided. Elsewhere pip builds it from source, which needs Rust 1.85 or later.

Python 3.10以降で使えます。処理はRust版のKirimojiが行います。wheelがある環境では、コンパイルは必要ありません。wheelがない環境では、pipがソースからビルドします。このときはRust 1.85以降が必要です。

## Quick start / すぐに試す

```python
import kirimoji

for word in kirimoji.split("東京に行った。"):
    print(word.surface, word.reading, word.base, kirimoji.pos_name(word.pos))

kirimoji.read("東京へ行きました。")                 # 'とうきょうへいきました。'
kirimoji.read("図書館", script="latin", units="long")  # 'toshokan'
kirimoji.ruby_html("本")
```

The functions above use the model m. `kirimoji.Model.bundled("m1")` and `"s"` are smaller, and `kirimoji.Model(path_or_bytes)` reads a `.bin` or `.bin.gz` model file.

上の関数はモデルmを使います。`kirimoji.Model.bundled("m1")`と`"s"`はより小さいモデルです。`kirimoji.Model(path_or_bytes)`は`.bin`か`.bin.gz`のモデルファイルを読み込みます。

## Offsets / 位置の単位

`start` and `end` count **code points**, as Python strings do: `text[word.start:word.end] == word.surface`. The JavaScript version counts UTF-16 units and the Rust and C++ versions bytes.

`start`と`end`は、Pythonの文字列と同じく**コードポイント**で数えます。`text[word.start:word.end] == word.surface`になります。JavaScript版はUTF-16の単位、Rust版とC++版はバイトで数えます。

## Errors / エラー

A damaged model file or a wrong option raises `kirimoji.KirimojiError`, a `ValueError` with a `code`.

モデルファイルが壊れている場合や、オプションの指定が間違っている場合は、`kirimoji.KirimojiError`が発生します。`ValueError`の一種で、`code`という属性があります。

## Same results / 同じ結果

This package gives the same results as the JavaScript package of the same version. Its core was compared with it on 438,425 texts with no difference.

このパッケージは、同じバージョンのJavaScriptパッケージと同じ結果を返します。中心の処理を438,425件の文章で比べて、違いはありませんでした。

## Licence / ライセンス

The code is MIT. The dictionary comes from UniDic-mecab 2.1.2 under its BSD licence: see `NOTICE.md`.

コードはMITライセンスです。辞書はUniDic-mecab 2.1.2から作ったもので、BSDライセンスです。`NOTICE.md`をご覧ください。
