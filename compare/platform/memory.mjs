// The resident memory each package adds: loaded, then 100,000 characters split, each in a process of its own; the
// middle of three runs. sudachi does not finish that much in reasonable time, so it gets 5,000.
// usage: node platform/memory.mjs [system ...]     writes results/memory.json
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { systems } from "../systems.mjs";

if (process.argv[2] === "one") {
  const sentences = JSON.parse(readFileSync(new URL("sentences.json", import.meta.url), "utf8"));
  const resident = () => {
    globalThis.gc();
    globalThis.gc();
    return process.memoryUsage().rss;
  };
  const before = resident();
  const run = await systems[process.argv[3]]();
  const wanted = Number(process.argv[4]);
  let length = 0;
  for (let i = 0; length < wanted; i = (i + 1) % sentences.length) {
    run(sentences[i]);
    length += sentences[i].length;
  }
  await new Promise((done) => setTimeout(done, 200));
  console.log(resident() - before);
  process.exit(0);
}

const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(systems);
const results = {};
for (const name of names) {
  const characters = name.startsWith("sudachi") ? 5000 : 100_000;
  const runs = [1, 2, 3].map(() =>
    Number(execFileSync(process.execPath, ["--expose-gc", import.meta.filename, "one", name, String(characters)], { encoding: "utf8" })),
  );
  const middle = runs.toSorted((a, b) => a - b)[1];
  results[name] = { megabytes: Math.round(middle / 1e6), runs: runs.map((bytes) => Math.round(bytes / 1e6)), characters };
  console.log(name, JSON.stringify(results[name]));
}
mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
writeFileSync(new URL("../results/memory.json", import.meta.url), JSON.stringify(results, null, 1));
