#!/bin/sh
# Makes the models from the UniDic source in data/unidic and the word counts in counts/. Free text decides which words
# a small model keeps and how its classes are drawn; the counts of that text are kept in the repository, so that the
# same commit gives the same models on any computer.
#
# COUNT=1 counts the words again, from data/tatoeba.tsv and data/wiki.txt, first with a model of every word made
# without counts. New counts give new models: then record them with
#   (cd models && shasum -a 256 xs.bin s.bin m1.bin m.bin > ../scripts/model.sha256)
set -e
cd "$(dirname "$0")/.."
build="node --max-old-space-size=8000 scripts/build-model.mjs"
pnpm run build
# WIKIPEDIA=0 pnpm run data && WIKIPEDIA=0 pnpm run model makes models that owe Wikipedia nothing.
texts="tatoeba wiki"
[ "${WIKIPEDIA:-1}" != 0 ] || texts=tatoeba
missing=
for text in $texts; do [ -f "counts/$text.json.gz" ] || missing=1; done
if [ -n "$missing" ] || [ "${COUNT:-0}" = 1 ]; then
  rm -f counts/tatoeba.json.gz counts/wiki.json.gz data/unidic/classes-*.json
  $build all:800000:1024
  node scripts/count-words.mjs $texts
fi
# The classes are drawn from the counts: ones kept from an earlier run would give another model.
rm -f data/unidic/classes-*.json
# m is the model to use: under 1.55 MB to download. m1 is about 1 MB, s about 200 kB.
$build xs:8000:96:1500 s:30000:128:1500 m1:150000:512 m:214000:512
if [ "${WIKIPEDIA:-1}" != 0 ] && [ "${COUNT:-0}" != 1 ] && ! (cd models && shasum -a 256 -c ../scripts/model.sha256); then
  echo "These are not the models recorded in scripts/model.sha256. A changed build script, dictionary, name list or"
  echo "setting (see build-model.mjs) gives other models: measure them and record their sums."
  exit 1
fi
