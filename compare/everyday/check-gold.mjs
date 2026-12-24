// Looks every marked word of the test up in JMdict, as the jisho repository holds it (CC BY-SA 4.0; read, not
// copied), and lists those where JMdict has the written form and none of the accepted readings.
// usage: node check-gold.mjs <path to jisho/src/data/words>
import { readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const readings = new Map();
for (const file of readdirSync(process.argv[2]).filter((f) => /^(common|e\d)/.test(f))) {
  const module = await import(pathToFileURL(`${process.argv[2]}/${file}`));
  for (const table of Object.values(module)) {
    for (const row of table.rows ?? []) {
      const [reading, written] = String(row).split("\t");
      if (!/^[ぁ-ゖァ-ヺー]+$/u.test(reading)) continue;
      for (const form of (written ?? "").split("|")) {
        if (!readings.has(form)) readings.set(form, new Set());
        readings.get(form).add(reading);
      }
    }
  }
}
const kata = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
let checked = 0;
const wrong = new Set();
for (const part of ["dev", "unseen"]) {
  for (const line of readFileSync(new URL(`${part}.tsv`, import.meta.url), "utf8").split("\n")) {
    if (line.startsWith("#") || /^(full name|surname|place|station)/.test(line)) continue;
    for (const [, surface, list] of line.matchAll(/\{([^|]+)\|([^}]+)\}/g)) {
      const known = readings.get(surface.normalize("NFKC"));
      if (!known) continue;
      checked++;
      const accepted = list.split(",").map(kata);
      if (![...known].some((r) => accepted.includes(kata(r)))) wrong.add(`${surface} ${list} (JMdict: ${[...known]})`);
    }
  }
}
console.log(`${checked} marked words are in JMdict; ${wrong.size} disagree`);
for (const line of wrong) console.log(line);
