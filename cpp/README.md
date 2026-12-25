# Kirimoji 切り文字 — C++ and C

Japanese words for C++17 and C: splits Japanese text into words and gives each word's reading, dictionary form and part of speech, plus furigana and Latin letters. The library is the Rust version of Kirimoji behind a C interface (`kirimoji.h`) and a C++ header (`kirimoji.hpp`). The model m is built in.

C++17とC向けの日本語の単語分割です。文章を単語に分け、単語ごとの読み、辞書形、品詞を調べます。ふりがなとローマ字も出せます。中身はRust版のKirimojiで、Cのインターフェース（`kirimoji.h`）とC++のヘッダー（`kirimoji.hpp`）から使います。モデルmが組み込まれています。

## Install / インストール

You need CMake 3.21 or later, a C++17 compiler, and Rust 1.80 or later. The model files are not kept in git. Take them from the published crate:

CMake 3.21以降、C++17のコンパイラー、Rust 1.80以降が必要です。モデルファイルはgitに入っていません。公開されたクレートから取り出します。

```sh
git clone https://github.com/johnmorrisdotca/kirimoji
cd kirimoji
curl -L https://static.crates.io/crates/kirimoji/kirimoji-0.1.1.crate | tar -xzf - kirimoji-0.1.1/models
mv kirimoji-0.1.1/models rust/models
cmake -S cpp -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
cmake --install build --config Release --prefix installed
```

Then, in your `CMakeLists.txt`:

続いて、自分の`CMakeLists.txt`に次の内容を書きます。

```cmake
find_package(kirimoji REQUIRED)
target_link_libraries(your_program PRIVATE kirimoji::kirimoji)
```

Configure your program with `-DCMAKE_PREFIX_PATH` set to the full path of the `installed` folder, so that CMake finds the package.

自分のプログラムをCMakeで構成するときは、`-DCMAKE_PREFIX_PATH`に`installed`フォルダーの絶対パスを指定します。指定しないと、CMakeはパッケージを見つけられません。

## Quick start / すぐに試す

```cpp
#include <iostream>
#include <kirimoji.hpp>

int main() {
    for (const auto &word : kirimoji::split("東京に行った。")) {
        std::cout << word.surface << '\t' << word.reading << '\t' << word.base << '\n';
    }
    std::cout << kirimoji::read("東京へ行きました。") << '\n';
}
```

## Offsets / 位置の単位

Text goes in and comes out as UTF-8. `start` and `end` are **bytes**. The JavaScript version counts UTF-16 units and the Python version code points.

文章の入力と出力はUTF-8です。`start`と`end`は**バイト**単位です。JavaScript版はUTF-16の単位、Python版はコードポイントで数えます。

## Errors and threads / エラーとスレッド

The C++ functions throw `kirimoji::Error`, with a `code()`. The C functions return `NULL` and put the reason in `*error`. A model may be used from several threads at once.

C++の関数は`kirimoji::Error`を投げます。`code()`で理由がわかります。Cの関数は失敗すると`NULL`を返し、理由を`*error`に入れます。1つのモデルを複数のスレッドから同時に使えます。

## Licence / ライセンス

The code is MIT. The dictionary comes from UniDic-mecab 2.1.2 under its BSD licence: a program that carries a model has to carry `NOTICE.md`.

コードはMITライセンスです。辞書はUniDic-mecab 2.1.2から作ったもので、BSDライセンスです。モデルを含むプログラムには、`NOTICE.md`も入れてください。
