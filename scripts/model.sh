#!/bin/sh
# Makes every model. The first one, of every word, is what the free text is counted with.
set -e
cd "$(dirname "$0")/.."
build="node --max-old-space-size=8000 scripts/build-model.mjs"
[ -f data/counts.json ] || { npm run build && $build all:800000:1024 && node scripts/count-words.mjs; }
$build xs:8000:96:1500 s:30000:128:1500 m:160000:512:700 l:450000:1024:700 all:800000:1024:700
