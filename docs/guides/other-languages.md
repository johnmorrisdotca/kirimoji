---
title: "Rust, Python and C++"
section: how-to
order: 12
description: "Install Kirimoji for Rust, Python or C++, what each language has, and how each counts places in a text."
---

The Rust, Python and C++ versions read the same model files as the JavaScript package and give the same words, readings, dictionary forms, parts of speech, furigana and Latin letters. Python and C++ use the Rust version inside.

## Install

| Language | Install | First call |
| --- | --- | --- |
| JavaScript | `npm install @johnmorrisdotca/kirimoji` | see [Getting started](getting-started.md) |
| Rust | `cargo add kirimoji` | `kirimoji::split("東京に行った。")` |
| Python 3.10 or later | `pip install kirimoji` | `kirimoji.split("東京に行った。")` |
| C++17 and C | built with CMake and Cargo: [instructions](https://github.com/johnmorrisdotca/kirimoji/tree/main/cpp#readme) | `kirimoji::split("東京に行った。")` |

## What each language has

| | JavaScript | Rust | Python | C++ | C |
| --- | --- | --- | --- | --- | --- |
| Words, readings, dictionary forms, parts of speech | yes | yes | yes | yes | yes |
| Short and long words | yes | yes | yes | yes | yes |
| Reading of a text in hiragana, katakana or Latin letters | yes | yes | yes | yes | yes |
| Furigana and ruby HTML | yes | yes | yes | yes | yes |
| Dictionary words at one place | yes | yes | yes | yes | yes |
| Readings and furigana from words you already have | yes | yes | no | no | no |
| Model m built in or beside | yes | yes | yes | yes | yes |
| Models m1 and s | yes | yes | yes | from a file | from a file |
| Model xs | yes | from a file | from a file | from a file | from a file |
| Runs in a web page | yes | no | no | no | no |

## Places in a text

Every word has a `start` and an `end`. Each language counts them as its own strings do, so the numbers differ where a text has characters such as 𠮷 or 😀.

| Language | Unit | `start` of 野 in 𠮷野家 |
| --- | --- | --- |
| JavaScript | UTF-16 units | 2 |
| Rust, C++, C | bytes of UTF-8 | 4 |
| Python | code points | 1 |
