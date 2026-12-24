#!/bin/sh
# Every quality table. sudachi takes a tenth of a second a call, so it is scored on the two test corpora only.
set -e
cd "$(dirname "$0")"
ALL="Intl.Segmenter,tiny-segmenter,budoux,kuromoji,@sglkc/kuromoji,lindera (IPADIC),lindera (UniDic),kirimoji xs,kirimoji s,kirimoji m,kirimoji l,kirimoji all"
SYSTEMS="$ALL" node eval.mjs gsd-test pud knbc
SYSTEMS="sudachi (mode C)" OUT=-sudachi node eval.mjs gsd-test pud
node sizes.mjs
