#!/bin/sh
# The files compare/ needs beyond fetch-data.sh: the other packages' dictionaries and a furigana list. Each is one
# release, checked by its sum. Used to measure only; nothing of them is in the package or the repository.
# usage: sh scripts/fetch-compare.sh
set -e
cd "$(dirname "$0")/.."
mkdir -p data/jmdict-furigana

get() {
  curl -sfL -o "$1" "$2"
  if ! echo "$3  $1" | shasum -a 256 -c - >/dev/null; then
    echo "$1 is not the file the figures were measured with" >&2
    exit 1
  fi
}

# lindera's IPADIC and UniDic dictionaries, release 7.4.3.
lindera=https://github.com/lindera/lindera/releases/download/v7.4.3
get data/lindera-ipadic.zip $lindera/lindera-ipadic-7.4.3.zip 645f711b3e5f17deae814ffe64acbdb333b730122e5c1782d61d9c20eeccbc30
get data/lindera-unidic.zip $lindera/lindera-unidic-7.4.3.zip ae178538b566625fe98065aa64de0870d17b5dd27740f24f27995d2dad2259aa
unzip -o -q data/lindera-ipadic.zip -d data
unzip -o -q data/lindera-unidic.zip -d data

# JmdictFurigana 2.3.1+2026-11-25 (CC BY-SA 4.0, from JMdict), for compare/furigana.mjs.
furigana=https://github.com/Doublevil/JmdictFurigana/releases/download/2.3.1%2B2026-11-25
get data/jmdict-furigana/JmdictFurigana.json.tar.gz $furigana/JmdictFurigana.json.tar.gz 7fd41fba23b37e1d1bb6faca4b754ea38a3904b6b4084656e62d58193df7c2c0
tar xzf data/jmdict-furigana/JmdictFurigana.json.tar.gz -C data/jmdict-furigana

# The other packages themselves.
cd compare && pnpm install --frozen-lockfile
