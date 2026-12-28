# Changelog

## [Unreleased]

## [0.2.1] - 2026-12-28

- The demo and the docs site have the family's new header, tabs, buttons and footer, from Kazoku UI 2.1. / デモとドキュメントサイトのヘッダー、タブ、ボタン、フッターを、Kazoku UI 2.1 の新しいものにしました。

## [0.2.0] - 2026-12-27

- A `kirimoji` command splits files or standard input into words, with `--json` for JSON output. / `kirimoji` コマンドで、ファイルや標準入力の文章を単語に分けられるようになりました。`--json` を付けるとJSONで出力します。
- Kirimoji is now available for Rust, Python and C++, with the same results from the same models. / Rust、Python、C++でも使えるようになりました。同じモデルを使い、結果も同じです。

## [0.1.2] - 2026-12-25

- A very long run of years or numbers takes time in proportion to its length. / 年や数がとても長く続く文章でも、かかる時間は長さに比例するだけになりました。

## [0.1.1] - 2026-12-25

Better readings in news text. / ニュースの文章の読みがよくなりました。

- The README starts with a table of size, memory and accuracy in the place of a picture. / READMEの最初の画像を、サイズ、メモリ、正確さの表に替えました。
- Clearer Japanese in the guides to moving from other packages. / 移行ガイドの日本語をわかりやすくしました。
- 米 is read べい where it means America (米政府, 米・カナダ) and こめ where it means rice, by the words beside it and near it. / アメリカを表す米は「べい」（米政府、米・カナダ）、お米を表す米は「こめ」と、前後の言葉を見て読み分けます。
- A number before more counters changes its sound as said: 一周 いっしゅう, 十周年 じゅっしゅうねん, 一社 いっしゃ, 一票 いっぴょう. / 音の変化どおりに読める助数詞が増えました（一周「いっしゅう」、十周年「じゅっしゅうねん」、一社「いっしゃ」、一票「いっぴょう」）。
- Short names of countries: 韓 かん, 英仏 えいふつ, 日ロ にちろ, 米印両政府 べいいんりょうせいふ. / 国名の略称の読みを直しました（韓「かん」、英仏「えいふつ」、日ロ「にちろ」、米印両政府「べいいんりょうせいふ」）。
- Usual readings: 百花 ひゃっか, 行革 ぎょうかく, 采女 うねめ, 浅草寺 せんそうじ, 嵯峨嵐山 さがあらしやま, 上京区 かみぎょうく. / ふつうの読みに直しました（百花「ひゃっか」、行革「ぎょうかく」、采女「うねめ」、浅草寺「せんそうじ」、嵯峨嵐山「さがあらしやま」、上京区「かみぎょうく」）。
- The models are made anew: a name costs more than a word or place spelled the same, and a noun whose kanji would not give its reading is kept more readily. / モデルを作り直しました。名前よりも、同じ書き方の言葉や地名を優先します。漢字一字ずつでは正しく読めない名詞は、モデルに残りやすくしました。
- A number and its counter are no longer read as a name spelled the same: 三本 さんぼん, 三枚 さんまい. 三本さん is still the name. / 数と助数詞の組み合わせは、同じ書き方の名前があっても、数として読みます（三本「さんぼん」、三枚「さんまい」）。「三本さん」は名前のままです。
- 仏 is ほとけ unless it means France, 神様 かみさま, 米子 よなご, 米油 こめあぶら. / 「仏」はフランスの意味でなければ「ほとけ」、「神様」は「かみさま」、「米子」は「よなご」、「米油」は「こめあぶら」と読みます。
- Compound words are read as said: 保険金 ほけんきん, 保険会社 ほけんがいしゃ, 水産物 すいさんぶつ, 今年度 こんねんど, 上半期 かみはんき, 市町村 しちょうそん, 第一人者 だいいちにんしゃ. / 複合語を、ふだん口にするとおりに読みます（保険金「ほけんきん」、保険会社「ほけんがいしゃ」、水産物「すいさんぶつ」、今年度「こんねんど」、上半期「かみはんき」、市町村「しちょうそん」、第一人者「だいいちにんしゃ」）。
- The largest model keeps verbs written with one kanji, so 米を研ぐ is read こめをとぐ. / 一番大きいモデルに、漢字一字で書く動詞を残すようにしました（米を研ぐ「こめをとぐ」）。
- Ludishtein Match is linked by its new name, Ludishtein. / Ludishtein Matchへのリンクを、新しい名前の「ルーディシュタイン（Ludishtein）」にしました。
- kuromoji, kuroshiro and japanese-tokenizer are added to the package's keywords. / パッケージのキーワードに、kuromoji、kuroshiro、japanese-tokenizerを加えました。

## [0.1.0] - 2026-12-25

The first release. / 最初のバージョンです。

- Word segmentation with readings, dictionary forms, parts of speech and offsets. / 文章を単語に区切り、読み、辞書形、品詞、位置を返します。
- Furigana, and readings in hiragana, katakana and Latin letters, in one call from a model and a text. / モデルと文章を渡して一回呼び出すと、ふりがなや、ひらがな・カタカナ・ローマ字の読みが得られます。
- Long words as an option: `units: "long"`. / `units: "long"` を指定すると、長い単語に区切ることもできます。
- `posName`, the English name of a part of speech. / `posName` は、品詞の英語名を返します。
- A run of Latin letters is kept as one word, whatever the dictionary holds of its pieces. / 続けて書かれたアルファベットは、その一部が辞書にあっても、一つの単語にします。
- Models of 214,000, 150,000 and 30,000 words. / 214,000語、150,000語、30,000語のモデルがあります。
- Every kind of space separates words. / どの種類の空白も、単語の区切りにします。
- Errors are `KirimojiError`, with a code. / エラーはコードの付いた `KirimojiError` です。
- A checksum in each model file detects damage, and model builds are reproducible. / モデルファイルのチェックサムで、破損を見つけます。モデルは何度作っても同じになります。
- Joined emoji, skin tones, flags and keycaps are one word each. / 複数を組み合わせた絵文字、肌の色を指定した絵文字、国旗、キーキャップの絵文字は、それぞれ一つの単語にします。
