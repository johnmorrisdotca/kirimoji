---
title: "困ったとき"
section: troubleshooting
order: 10
description: "表示されることがあるエラーと、その対処。"
---

**"No DecompressionStream here"。** ブラウザーや実行環境が古く、モデルを展開できません。サーバーかビルドで `.bin.gz` を展開し、そのバイト列を `openModel` に渡します。

**"these words are not of this text"。** `read`、`readings`、`furigana` に、別の文章の語を渡しています。分けたときと同じ文章を渡すか、モデルと文章を渡して関数に分けさせます。

**"not a model file this version reads"。** モデルではないデータか、別の版のモデルです。コードと同じパッケージのモデルを読み込んでください。

**語の読みが違う。** [できないこと](notes-and-limits.md)を見てください。文全体を添えて報告していただくと助かります。
