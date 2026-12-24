// Lines of modern Japanese from Aozora Bunko, for counting words: the public-domain works in today's characters and
// kana (新字新仮名), one work in every `step`, up to about 15 million characters.
// The file: https://huggingface.co/datasets/globis-university/aozorabunko-clean (aozorabunko-dedupe-clean.jsonl.gz).
// usage: gunzip -c aozora.jsonl.gz | node scripts/aozora-text.mjs > data/aozora.txt
import { createInterface } from "node:readline";

const step = 3;
let modern = 0;
let characters = 0;
for await (const line of createInterface({ input: process.stdin })) {
  const { text, meta } = JSON.parse(line);
  if (meta.文字遣い種別 !== "新字新仮名" || meta.作品著作権フラグ !== "なし" || modern++ % step) continue;
  for (const part of text.split("\n")) {
    if (part.length <= 15 || characters >= 15e6) continue;
    characters += part.length;
    console.log(part.trim());
  }
}
