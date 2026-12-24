# Changelog

## Not released yet

- Splitting into words with readings, dictionary forms, parts of speech and offsets.
- Furigana, and readings in hiragana, katakana and Latin letters, in one call from a model and a text.
- Long words as an option: `units: "long"`.
- `posName`, the English name of a part of speech.
- A run of Latin letters is kept as one word, whatever the dictionary holds of its pieces.
- Models of 214,000, 150,000 and 30,000 words.

Corrected before the first release:

- A cut, damaged or newer model file is refused with a clear error. / 壊れたモデルや新しい形式のモデルは、わかりやすいエラーで断ります。
- Kana with a separate voicing mark, variation selectors and accents no longer cut a word apart. / 分かれた濁点や異体字セレクタで語が切れないようにしました。
- Every kind of space is between words. / どの種類の空白も語の区切りにします。
- Words such as constructor in a text no longer break reading. / constructor などの語で読みが壊れないようにしました。
- Long texts take time in step with their length. / 長い文章でも、時間は長さに比例します。
- A clue for a reading counts only near its word. / 読みの手がかりは、その語の近くだけを見ます。
- Unknown script and unit names, and words out of order, are refused. / 知らない指定や順番の違う語はエラーにします。
- A circle typed for 〇 stays as written. / 〇の代わりに打った丸は、そのまま返します。
- `openModel` and `readModel` open a model; `read` and `readings` take the script in their options. / モデルは `openModel` と `readModel` で開き、`read` と `readings` は文字の種類をオプションで指定します。
- Errors are `KirimojiError`, with a code. / エラーはコードの付いた `KirimojiError` です。
- The dictionary form of Latin letters is as wide as what was typed. / ローマ字の辞書の形は、入力と同じ幅になります。
- A damaged model is found by a sum in the file, and the models are the same however often they are made. / ファイルの中の検査値で壊れたモデルを見つけます。モデルは何度作っても同じになります。
