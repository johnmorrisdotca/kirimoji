#!/bin/sh
# Downloads the dictionary source and the checked corpora into data/ (not committed).
set -e
cd "$(dirname "$0")/.."
mkdir -p data/unidic data/gsd data/pud data/knbc
# "sh scripts/fetch-data.sh model" fetches only what a model is made from: the counts of free text are in counts/.
curl -sfL -o data/unidic.zip https://clrd.ninjal.ac.jp/unidic_archive/cwj/2.1.2/unidic-mecab-2.1.2_src.zip
if ! echo "6cce98269214ce7de6159f61a25ffc5b436375c098cc86d6aa98c0605cbf90d4  data/unidic.zip" | shasum -a 256 -c - >/dev/null; then
  echo "data/unidic.zip is not the UniDic 2.1.2 source the models are made from" >&2
  exit 1
fi
unzip -o -q -j data/unidic.zip -d data/unidic
[ "$1" != model ] || exit 0
# The commits the figures were measured on.
gsd=c662dc96ed5ee5ac0fc8b5e44261557e431f50e6
pud=cf69c5c100e8dfd2439f6e97924188db83ae39d7
for part in dev test; do
  curl -sfL -o data/gsd/$part.conllu https://raw.githubusercontent.com/UniversalDependencies/UD_Japanese-GSD/$gsd/ja_gsd-ud-$part.conllu
done
curl -sfL -o data/pud/test.conllu https://raw.githubusercontent.com/UniversalDependencies/UD_Japanese-PUD/$pud/ja_pud-ud-test.conllu
curl -sfL -o data/knbc.tar.bz2 https://nlp.ist.i.kyoto-u.ac.jp/kuntt/KNBC_v1.0_090925_utf8.tar.bz2
tar xjf data/knbc.tar.bz2 -C data/knbc --strip-components=1
curl -sfL -o data/tatoeba.tsv.bz2 https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences.tsv.bz2
bunzip2 -kf data/tatoeba.tsv.bz2
# Readings people wrote, for compare/whole.mjs. Both Tatoeba files are made anew each week, so a later copy gives other
# counts, another model and other figures.
mkdir -p data/tatoeba-read
curl -sfL -o data/tatoeba-read/jpn_transcriptions.tsv.bz2 https://downloads.tatoeba.org/exports/per_language/jpn/jpn_transcriptions.tsv.bz2
bunzip2 -kf data/tatoeba-read/jpn_transcriptions.tsv.bz2
# The first 40 MB of the first part of the Japanese Wikipedia dump of 1 December 2026; a cut bzip2 file still gives
# its whole blocks. WIKIPEDIA=0 leaves it out.
if [ "${WIKIPEDIA:-1}" != 0 ]; then
  curl -sfL -r 0-41943039 -o data/jawiki-piece.bz2 https://dumps.wikimedia.org/jawiki/20261201/jawiki-20261201-pages-articles1.xml-p1p114794.bz2
  { bunzip2 -c data/jawiki-piece.bz2 2>/dev/null || true; } | node scripts/wiki-text.mjs > data/wiki.txt
fi
