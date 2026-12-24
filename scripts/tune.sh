#!/bin/sh
# Which words to keep, and how many classes: each setting is scored on GSD dev, the only corpus anything is
# chosen on. usage: sh scripts/tune.sh "<lambda> <share> <name:words:classes>..." ...
set -e
cd "$(dirname "$0")/.."
for setting in "$@"; do
  set -- $setting
  lambda=$1 share=$2
  shift 2
  echo "== lambda $lambda share $share $*"
  LAMBDA=$lambda SHARE=$share node --max-old-space-size=8000 scripts/build-model.mjs "$@"
  names=$(printf 'viterbite %s,' "${@%%:*}")
  (cd compare && SYSTEMS="${names%,}" node eval.mjs gsd-dev)
done
