---
title: "Troubleshooting"
section: troubleshooting
order: 10
description: "Errors you may see, and what to do about them."
---

Every error this package raises is a `KirimojiError`. Its `code` says what went wrong, so that a page can act on it:

| `code` | What to do |
| --- | --- |
| `not-a-model` | The data is not a model this version can read; often it is an error page served in place of the file. Import the model from the same package as the code. |
| `model-cut-short` | The download stopped early, or something was added to the file. Download it again. |
| `model-damaged` | The file is complete but its contents have changed. Download it again. |
| `model-newer` | The model comes from a later version. Update the package. |
| `no-decompression` | The browser or runtime is too old to unpack the model. Unpack the `.bin.gz` file on the server, or in your build, and give `openModel` the bytes. |
| `bad-argument` | A function was given something it does not take. The message names it. For example, "these words are not of this text": `read`, `readings` or `furigana` was given the words of another text. |

**A word is read wrongly.** See [Limits](notes-and-limits.md). A report with the whole sentence helps most.
