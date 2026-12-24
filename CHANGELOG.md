# Changelog

## Unreleased

- Word segmentation with readings, dictionary forms, parts of speech and offsets. / 文章を単語に区切り、読み、辞書形、品詞、位置を返します。
- Furigana, and readings in hiragana, katakana and Latin letters, in one call from a model and a text. / モデルと文章を渡して一回呼び出すと、ふりがなや、ひらがな・カタカナ・ローマ字の読みが得られます。
- Long words as an option: `units: "long"`. / `units: "long"` を指定すると、長い単語に区切ることもできます。
- `posName`, the English name of a part of speech. / `posName` は、品詞の英語名を返します。
- A run of Latin letters is kept as one word, whatever the dictionary holds of its pieces. / 続けて書かれたアルファベットは、その一部が辞書にあっても、一つの単語にします。
- Models of 214,000, 150,000 and 30,000 words. / 214,000語、150,000語、30,000語のモデルがあります。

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
- Joined emoji, skin tones, flags and keycaps are one word each. / 複数を組み合わせた絵文字、肌の色を指定した絵文字、国旗、キーキャップの絵文字は、それぞれ一つの単語にします。
- Half of a surrogate pair no longer loses text. / 壊れた文字（サロゲートペアの片方）があっても、文章が欠けないようにしました。
- A missing model or a wrong argument raises `KirimojiError`. / モデルがないときや、引数が正しくないときは、`KirimojiError` のエラーにします。
- `wordsAt` reads marks typed apart as `split` does. / `wordsAt` は、分かれて入力された濁点を `split` と同じように読みます。
