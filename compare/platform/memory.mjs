// The memory each package adds to a process: loaded, then 100,000 characters split, each in a process of its own; the
// middle of three runs by total. Private memory and file pages are told apart, as only Linux does: a figure from another
// system would leave one of them out. sudachi does not finish that much in reasonable time, so it gets 5,000.
// usage, on Linux (the official node:26-slim image): node platform/memory.mjs [system ...]     writes results/memory.json
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { systems } from "../systems.mjs";

if (process.platform !== "linux") {
  console.error("memory.mjs runs on Linux only: elsewhere the figure leaves out memory. Run it in node:26-slim.");
  process.exit(1);
}

/** Private memory and file pages of this process, in bytes. */
const resident = () => {
  globalThis.gc();
  globalThis.gc();
  const status = readFileSync("/proc/self/status", "utf8");
  const bytes = (name) => 1024 * Number(status.match(new RegExp(`^${name}:\\s+(\\d+) kB`, "m"))[1]);
  return { private: bytes("RssAnon"), file: bytes("RssFile") };
};

if (process.argv[2] === "one") {
  const sentences = JSON.parse(readFileSync(new URL("sentences.json", import.meta.url), "utf8"));
  const before = resident();
  const run = await systems[process.argv[3]]();
  const wanted = Number(process.argv[4]);
  let length = 0;
  for (let i = 0; length < wanted; i = (i + 1) % sentences.length) {
    run(sentences[i]);
    length += sentences[i].length;
  }
  await new Promise((done) => setTimeout(done, 200));
  const after = resident();
  console.log(JSON.stringify({ private: after.private - before.private, file: after.file - before.file }));
  process.exit(0);
}

const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(systems);
const results = {};
const megabytes = (bytes) => Math.round(bytes / 1e6);
for (const name of names) {
  const characters = name.startsWith("sudachi") ? 5000 : 100_000;
  const runs = [1, 2, 3].map(() =>
    JSON.parse(execFileSync(process.execPath, ["--expose-gc", import.meta.filename, "one", name, String(characters)], { encoding: "utf8" })),
  );
  const sum = (run) => run.private + run.file;
  const middle = runs.toSorted((a, b) => sum(a) - sum(b))[1];
  results[name] = {
    total: megabytes(sum(middle)),
    private: megabytes(middle.private),
    file: megabytes(middle.file),
    runs: runs.map((run) => megabytes(sum(run))),
    characters,
  };
  console.log(name, JSON.stringify(results[name]));
}
mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
writeFileSync(new URL("../results/memory.json", import.meta.url), JSON.stringify(results, null, 1));
