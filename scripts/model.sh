#!/bin/sh
# Makes the models. Free text decides which words a small model keeps and how its classes are drawn, so it is
# counted first, with a model of every word made without counts.
set -e
cd "$(dirname "$0")/.."
build="node --max-old-space-size=8000 scripts/build-model.mjs"
if [ ! -f data/counts-tatoeba.json ] || [ ! -f data/counts-wiki.json ]; then
  pnpm run build
  rm -f data/counts-tatoeba.json data/counts-wiki.json data/unidic/classes-*.json
  $build all:800000:1024
  node scripts/count-words.mjs
  rm -f data/unidic/classes-*.json
fi
# m is the model to use: under 1.5 MB to download. m1 is about 1 MB, s about 200 kB.
$build xs:8000:96:1500 s:30000:128:1500 m1:150000:512 m:216000:512
