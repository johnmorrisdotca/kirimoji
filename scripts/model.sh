#!/bin/sh
# Makes the models. Free text decides which words a small model keeps and how its classes are drawn, so it is
# counted first, with a model of every word made without counts.
set -e
cd "$(dirname "$0")/.."
build="node --max-old-space-size=8000 scripts/build-model.mjs"
# WIKIPEDIA=0 pnpm run data && WIKIPEDIA=0 pnpm run model counts Tatoeba alone and makes models without Wikipedia.
texts="tatoeba wiki"
[ "${WIKIPEDIA:-1}" != 0 ] || texts=tatoeba
missing=
for text in $texts; do [ -f "data/counts-$text.json" ] || missing=1; done
if [ -n "$missing" ]; then
  pnpm run build
  rm -f data/counts-tatoeba.json data/counts-wiki.json data/unidic/classes-*.json
  $build all:800000:1024
  node scripts/count-words.mjs $texts
  rm -f data/unidic/classes-*.json
fi
# The classes are drawn from the counts: ones kept from an earlier count would give another model.
rm -f data/unidic/classes-*.json
# m is the model to use: under 1.5 MB to download. m1 is about 1 MB, s about 200 kB.
$build xs:8000:96:1500 s:30000:128:1500 m1:150000:512 m:214000:512
