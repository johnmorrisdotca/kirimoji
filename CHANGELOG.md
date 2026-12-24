# Changelog

## Unreleased

- Word segmentation with readings, dictionary forms, parts of speech and offsets.
- Furigana, and readings in hiragana, katakana and Latin letters, in one call from a model and a text.
- Long words as an option: `units: "long"`.
- `posName`, the English name of a part of speech.
- A run of Latin letters is kept as one word, whatever the dictionary holds of its pieces.
- Models of 214,000, 150,000 and 30,000 words.

Also in this first release:

- A truncated, damaged or newer model file is rejected with a clear error. / 途中で切れた、壊れた、または新しい形式のモデルは、わかりやすいエラーにします。
- Separate voicing marks, variation selectors and combining accents do not split a word. / 分かれて入力された濁点、異体字セレクタ、結合アクセントで、単語が切れないようにしました。
- Every kind of space separates words. / どの種類の空白も、単語の区切りにします。
- Text containing words such as "constructor" is read normally. / constructor のような単語を含む文章も、正しく読めます。
- Processing time grows in proportion to text length. / 処理時間は、文章の長さに比例して増えます。
- A reading rule looks only at words near the one it reads. / 読みを決めるきまりは、近くの単語だけを見ます。
- Unknown script or unit names, and words out of order, raise an error. / 知らない script や units の指定、順番が違う単語は、エラーにします。
- A circle typed in place of 〇 is left as written. / 〇の代わりに打った丸記号は、そのまま残します。
- `openModel` and `readModel` open a model; `read` and `readings` take the script as an option. / モデルは `openModel` と `readModel` で開き、`read` と `readings` は文字の種類をオプションで受け取ります。
- Errors are `KirimojiError`, with a code. / エラーはコードの付いた `KirimojiError` です。
- The dictionary form of Latin letters keeps the width (full or half) that was typed. / アルファベットの辞書形は、入力と同じ全角・半角になります。
- A checksum in each model file detects damage, and model builds are reproducible. / モデルファイルのチェックサムで、破損を見つけます。モデルは何度作っても同じになります。
