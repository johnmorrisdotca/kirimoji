---
title: "Troubleshooting"
section: troubleshooting
order: 10
description: "Errors you may see, and what to do about them."
---

**"No DecompressionStream here".** The browser or runtime is too old to unpack the model. Unpack the `.bin.gz` file on
the server, or in your build, and give `openModel` the bytes.

**"these words are not of this text".** `read`, `readings` or `furigana` was given the words of another text. Give the
same text that was split, or give the model and the text and let the function split it.

**"not a model file this version reads".** The bytes are not a model, or are from another version. Import the model from
the same package as the code.

**A word is read wrongly.** See [Limits](notes-and-limits.md). A report with the whole sentence helps most.
