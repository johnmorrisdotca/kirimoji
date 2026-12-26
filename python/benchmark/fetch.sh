#!/bin/sh
# The dictionaries and models the other packages need beside their Python packages, into the folder given.
# Needs gh and zstd. usage: sh fetch.sh <folder>
set -e
to=$1
mkdir -p "$to/vaporetto" "$to/vibrato"
gh release download v0.5.0 --repo daac-tools/vaporetto-models -p 'bccwj-suw+unidic_pos+kana.tar.xz' -D "$to/vaporetto" --clobber
tar -xJf "$to/vaporetto/bccwj-suw+unidic_pos+kana.tar.xz" -C "$to/vaporetto"
zstd -dqf "$to/vaporetto/bccwj-suw+unidic_pos+kana/bccwj-suw+unidic_pos+kana.model.zst" -o "$to/vaporetto/model.bin"
for name in ipadic-mecab-2_7_0 unidic-mecab-2_1_2 'bccwj-suw+unidic-cwj-3_1_1-extracted+compact'; do
  gh release download v0.5.0 --repo daac-tools/vibrato -p "$name.tar.xz" -D "$to/vibrato" --clobber
  tar -xJf "$to/vibrato/$name.tar.xz" -C "$to/vibrato"
  zstd -dqf "$to/vibrato/$name/system.dic.zst" -o "$to/vibrato/$name.dic"
done
