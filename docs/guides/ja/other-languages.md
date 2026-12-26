---
title: "Rust、Python、C++"
section: how-to
order: 12
description: "Rust、Python、C++でKirimojiをインストールする方法、言語ごとにできること、文章中の位置の数え方を説明します。"
---

Rust版、Python版、C++版は、JavaScriptパッケージと同じモデルファイルを読み込みます。単語、読み、辞書形、品詞、ふりがな、ローマ字も同じ結果になります。Python版とC++版は、内部でRust版を使っています。

## インストール

| 言語 | インストール | 最初の呼び出し |
| --- | --- | --- |
| JavaScript | `npm install @johnmorrisdotca/kirimoji` | [使い始める](getting-started.md)を参照 |
| Rust | `cargo add kirimoji` | `kirimoji::split("東京に行った。")` |
| Python 3.10以降 | `pip install kirimoji` | `kirimoji.split("東京に行った。")` |
| C++17とC | CMakeとCargoでビルドします（[手順](https://github.com/johnmorrisdotca/kirimoji/tree/main/cpp#readme)） | `kirimoji::split("東京に行った。")` |

## 言語ごとにできること

| | JavaScript | Rust | Python | C++ | C |
| --- | --- | --- | --- | --- | --- |
| 単語、読み、辞書形、品詞 | ○ | ○ | ○ | ○ | ○ |
| 短い単語と長い単語 | ○ | ○ | ○ | ○ | ○ |
| 文章の読み（ひらがな、カタカナ、ローマ字） | ○ | ○ | ○ | ○ | ○ |
| ふりがなと、rubyタグのHTML | ○ | ○ | ○ | ○ | ○ |
| 指定した位置から始まる辞書の単語 | ○ | ○ | ○ | ○ | ○ |
| 分割済みの単語から読みやふりがなを作る | ○ | ○ | × | × | × |
| モデルm（同梱） | ○ | ○ | ○ | ○ | ○ |
| モデルm1とs | ○ | ○ | ○ | ファイルから | ファイルから |
| モデルxs | ○ | ファイルから | ファイルから | ファイルから | ファイルから |
| ウェブページで動く | ○ | × | × | × | × |

## 文章中の位置

どの単語にも`start`と`end`があります。数え方は、その言語の文字列と同じです。そのため、𠮷や😀のような文字があると、言語によって数字が変わります。

| 言語 | 単位 | 𠮷野家の「野」の`start` |
| --- | --- | --- |
| JavaScript | UTF-16の単位 | 2 |
| Rust、C++、C | UTF-8のバイト | 4 |
| Python | コードポイント | 1 |
