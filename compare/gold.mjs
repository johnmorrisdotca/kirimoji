// The checked corpora. Each sentence is its text without white space and its words as spans of that text.
import { readdirSync, readFileSync, statSync } from "node:fs";

const data = new URL("../data/", import.meta.url);
const squeeze = (text) => text.replace(/\s+/gu, "");

function conllu(file) {
  const sentences = [];
  for (const block of readFileSync(new URL(file, data), "utf8").split("\n\n")) {
    const words = [];
    let text = "";
    for (const line of block.split("\n")) {
      if (!/^\d+\t/.test(line)) continue;
      const [, form, , upos, xpos, , , , , misc] = line.split("\t");
      const info = /UnidicInfo=([^|]*(?:\|(?![A-Za-z]+=)[^|]*)*)/.exec(misc)?.[1].split(",") ?? [];
      const word = squeeze(form);
      words.push({
        start: text.length,
        end: text.length + word.length,
        surface: word,
        upos,
        xpos,
        base: info[3],
        reading: info[4],
      });
      text += word;
    }
    if (words.length) sentences.push({ text, words });
  }
  return sentences;
}

// KNBC: blogs, cut by the JUMAN standard, which neither UniDic nor IPADIC follows.
function knbc() {
  const sentences = [];
  const root = new URL("knbc/corpus1/", data);
  for (const name of readdirSync(root).sort()) {
    const path = new URL(name, root);
    const files = statSync(path).isDirectory()
      ? readdirSync(path)
          .sort()
          .map((f) => new URL(`${name}/${f}`, root))
      : [path];
    for (const file of files) {
      let words = [];
      let text = "";
      for (const line of readFileSync(file, "utf8").split("\n")) {
        if (line === "EOS") {
          if (words.length) sentences.push({ text, words });
          words = [];
          text = "";
          continue;
        }
        if (!line || /^[#*+@]/.test(line)) continue;
        const [surface, reading, lemma, pos] = line.split(" ");
        const word = squeeze(surface);
        if (!word) continue;
        words.push({
          start: text.length,
          end: text.length + word.length,
          surface: word,
          xpos: pos,
          base: lemma,
          reading,
        });
        text += word;
      }
    }
  }
  return sentences;
}

export const corpora = {
  "gsd-dev": () => conllu("gsd/dev.conllu"),
  "gsd-test": () => conllu("gsd/test.conllu"),
  pud: () => conllu("pud/test.conllu"),
  knbc,
};
