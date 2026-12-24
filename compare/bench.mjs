// Speed, in turns within one process, the best of many; and the time to the first result, each in a process of
// its own. The computer this ran on is shared: compare the ratios, not the figures.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { corpora } from "./gold.mjs";
import { systems } from "./systems.mjs";

if (process.argv[2] === "first") {
  const start = performance.now();
  const run = await systems[process.argv[3]]();
  const words = run("今日は東京で友達と映画を見ました。");
  console.log(`${performance.now() - start} ${words.length}`);
  process.exit(0);
}

const all = [...corpora["gsd-test"](), ...corpora.pud()];
const long = all.map((s) => s.text).join("");
const short = corpora.knbc().map((s) => s.text).filter((t) => t.length <= 40).slice(0, 2000);
const shortLength = short.reduce((a, t) => a + t.length, 0);

const names = Object.keys(systems);
const runs = {};
for (const name of names) runs[name] = await systems[name]();
const best = Object.fromEntries(names.map((n) => [n, { long: Infinity, short: Infinity, first: Infinity }]));
const rounds = 9;
let checked = 0;
for (let round = 0; round < rounds; round++) {
  for (const name of round % 2 ? [...names].reverse() : names) {
    const run = runs[name];
    let t = performance.now();
    checked += run(long).length;
    best[name].long = Math.min(best[name].long, performance.now() - t);
    t = performance.now();
    for (const text of short) checked += run(text).length;
    best[name].short = Math.min(best[name].short, performance.now() - t);
  }
}
for (let round = 0; round < 5; round++) {
  for (const name of names) {
    const out = execFileSync(process.execPath, [import.meta.filename, "first", name], { encoding: "utf8" });
    best[name].first = Math.min(best[name].first, Number(out.split(" ")[0]));
  }
}
const results = { load: loadavg(), longLength: long.length, shortLength, shortCount: short.length, checked, systems: {} };
for (const name of names) {
  results.systems[name] = {
    longCharsPerSecond: Math.round((long.length / best[name].long) * 1000),
    shortCharsPerSecond: Math.round((shortLength / best[name].short) * 1000),
    firstResultMs: Math.round(best[name].first),
  };
}
console.table(results.systems);
mkdirSync(new URL("results/", import.meta.url), { recursive: true });
writeFileSync(new URL("results/speed.json", import.meta.url), JSON.stringify(results, null, 1));
