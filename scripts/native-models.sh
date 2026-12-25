#!/bin/sh
# Puts the models where the crate takes them into itself, after making sure they are the recorded ones.
# usage: sh scripts/native-models.sh   (after `pnpm run model`)
set -e
cd "$(dirname "$0")/.."
(cd models && shasum -a 256 -c ../scripts/model.sha256)
mkdir -p rust/models
cp models/m.bin.gz models/m1.bin.gz models/s.bin.gz rust/models/
