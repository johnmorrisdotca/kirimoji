# Kirimoji 切り文字 — Rust

Japanese words: splits Japanese text into words and gives each word's reading, dictionary form and part of speech, plus furigana and Latin letters. No other crates, no unsafe code, and nothing is sent anywhere.

日本語の文章を単語に分け、単語ごとの読み、辞書形、品詞を調べます。ふりがなとローマ字も出せます。ほかのクレートは要りません。unsafeなコードはありません。文章はどこにも送りません。

## Install / インストール

```
cargo add kirimoji
```

The crate carries three models and is about 2.9 MB to download. It needs Rust 1.80 or later.

クレートには3つのモデルが入っています。ダウンロードは約2.9 MBです。Rust 1.80以降が必要です。

## Quick start / すぐに試す

```rust
for word in kirimoji::split("東京に行った。") {
    println!("{}\t{}\t{}\t{}", word.surface, word.reading, word.base, kirimoji::pos_name(word.pos));
}
assert_eq!(kirimoji::read("東京へ行きました。"), "とうきょうへいきました。");
println!("{}", kirimoji::ruby_html("本を読む"));
```

The first call reads the model, which takes a moment. Later calls use it again.

最初の呼び出しでモデルを読み込むため、少し時間がかかります。次からは読み込んだモデルを使います。

## Offsets / 位置の単位

`start` and `end` are **bytes** of the text given, so `&text[word.start..word.end]` is the word. The JavaScript version counts UTF-16 units and the Python version code points.

`start`と`end`は、渡した文章の中の位置を**バイト**で数えた値です。`&text[word.start..word.end]`で単語を取り出せます。JavaScript版はUTF-16の単位、Python版はコードポイントで数えます。

## Models / モデル

| Feature / 機能 | Model / モデル | Use / 使い方 |
| --- | --- | --- |
| `model` (default / 標準) | m | `Model::bundled()` |
| `model-m1` | m1 | `Model::bundled_m1()` |
| `model-s` | s | `Model::bundled_s()` |

With `default-features = false` no model is built in. Read one with `Model::open(path)` or `Model::from_bytes(&bytes)`. These take the same `.bin` and `.bin.gz` files as the JavaScript version. A damaged file is refused with an error.

`default-features = false`にすると、モデルは組み込まれません。`Model::open(path)`か`Model::from_bytes(&bytes)`で読み込みます。JavaScript版と同じ`.bin`と`.bin.gz`のファイルを使えます。壊れたファイルはエラーになります。

## Same results / 同じ結果

This crate gives the same words, readings, dictionary forms, parts of speech, furigana and Latin letters as the JavaScript package of the same version. It was compared on 438,425 texts with no difference.

このクレートは、同じバージョンのJavaScriptパッケージと同じ結果を返します。単語、読み、辞書形、品詞、ふりがな、ローマ字を438,425件の文章で比べて、違いはありませんでした。

## Licence / ライセンス

The code is MIT. The dictionary comes from UniDic-mecab 2.1.2 under its BSD licence: a program that carries a model has to carry `NOTICE.md`.

コードはMITライセンスです。辞書はUniDic-mecab 2.1.2から作ったもので、BSDライセンスです。モデルを含むプログラムには、`NOTICE.md`も入れてください。
