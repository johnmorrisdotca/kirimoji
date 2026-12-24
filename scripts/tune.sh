#!/bin/sh
# Each setting is built and scored on GSD dev. A setting is the environment the builder reads and the models:
# usage: sh scripts/tune.sh "ROUNDS=3 WIKI=0.5 p:240000:512" ...
set -e
cd "$(dirname "$0")/.."
for setting in "$@"; do
  vars="" models="" names=""
  for part in $setting; do
    case $part in
      *=*) vars="$vars $part" ;;
      *) models="$models $part" names="$names ${part%%:*}" ;;
    esac
  done
  echo "== $setting"
  env $vars node --max-old-space-size=8000 scripts/build-model.mjs $models
  node compare/dev.mjs $names
  node compare/everyday/score.mjs dev $names | grep -E "index|all|name|katakana|counter|casual"
done
