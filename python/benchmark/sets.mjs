// The whole-sentence and everyday-text tests as compare/whole.mjs and compare/everyday/score.mjs read them.
import { readFileSync } from "node:fs";
import { longVowels, toKatakana } from "../../scripts/reading.mjs";

const hiragana = (text) => text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
export const bare = (text) => hiragana(text.normalize("NFKC")).replace(/[\s\p{P}\p{S}]/gu, "");
export const sound = (s) => longVowels(toKatakana(s));

/** The unseen sentences of the whole-sentence test. */
export function whole() {
  return readFileSync(new URL("../../data/tatoeba-read/jpn_transcriptions.tsv", import.meta.url), "utf8")
    .split("\n")
    .map((line) => line.split("\t"))
    .filter(([id, , script, who]) => script === "Hrkt" && who && Number(id) % 2 === 1)
    .filter((_, i) => i % 8 === 0)
    .map(([, , , , marked]) => ({
      text: marked.replace(/\[([^|\]]+)\|[^\]]*\]/g, "$1"),
      gold: bare(marked.replace(/\[[^|\]]+\|([^\]]*)\]/g, (_, readings) => readings.replaceAll("|", ""))),
      figures: /[0-9０-９]/.test(marked),
    }))
    .filter(({ gold }) => !/\p{sc=Han}/u.test(gold));
}

export function everyday() {
  return readFileSync(new URL("../../compare/everyday/unseen.tsv", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const [kind, marked] = line.split("\t");
      const targets = [];
      let text = "";
      for (const piece of marked.split(/(\{[^}]+\})/u)) {
        if (!piece.startsWith("{")) {
          text += piece;
          continue;
        }
        const [surface, readings] = piece.slice(1, -1).split("|");
        targets.push({ start: text.length, end: text.length + surface.length, readings: readings.split(",").map(sound) });
        text += surface;
      }
      return { kind, text: text.replace(/\s/gu, ""), targets };
    });
}
