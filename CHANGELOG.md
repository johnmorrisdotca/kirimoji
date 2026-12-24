# Changelog

## Unreleased

- Word segmentation with readings, dictionary forms, parts of speech and offsets.
- Furigana, and readings in hiragana, katakana and Latin letters, in one call from a model and a text.
- Long words as an option: `units: "long"`.
- `posName`, the English name of a part of speech.
- A run of Latin letters is kept as one word, whatever the dictionary holds of its pieces.
- Models of 214,000, 150,000 and 30,000 words.

Also in this first release:

- A truncated, damaged or newer model file is rejected with a clear error. / 壊れたモデルや新しい形式のモデルは、わかりやすいエラーで断ります。
- Separate voicing marks, variation selectors and combining accents do not split a word. / 分かれた濁点や異体字セレクタで語が切れないようにしました。
- Every kind of space separates words. / どの種類の空白も語の区切りにします。
- Text containing words such as "constructor" is read normally. / constructor などの語で読みが壊れないようにしました。
- Processing time grows in proportion to text length. / 長い文章でも、時間は長さに比例します。
- A reading rule looks only at words near the one it reads. / 読みの手がかりは、その語の近くだけを見ます。
- Unknown script or unit names, and words out of order, raise an error. / 知らない指定や順番の違う語はエラーにします。
- A circle typed in place of 〇 is left as written. / 〇の代わりに打った丸は、そのまま返します。
- `openModel` and `readModel` open a model; `read` and `readings` take the script as an option. / モデルは `openModel` と `readModel` で開き、`read` と `readings` は文字の種類をオプションで指定します。
- Errors are `KirimojiError`, with a code. / エラーはコードの付いた `KirimojiError` です。
- The dictionary form of Latin letters keeps the width (full or half) that was typed. / ローマ字の辞書の形は、入力と同じ幅になります。
- A checksum in each model file detects damage, and model builds are reproducible. / ファイルの中の検査値で壊れたモデルを見つけます。モデルは何度作っても同じになります。
