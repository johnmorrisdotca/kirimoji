// The memory each package holds once it has split a first sentence: heap and array buffers, one process each.
// usage: node --expose-gc platform/memory.mjs <system>
import { systems } from "../systems.mjs";

const used = () => {
  globalThis.gc();
  globalThis.gc();
  const { heapUsed, external, rss } = process.memoryUsage();
  return [heapUsed + external, rss];
};
const [before, rssBefore] = used();
const run = await systems[process.argv[2]]();
run("今日は東京で友達と映画を見ました。");
await new Promise((done) => setTimeout(done, 200));
const [after, rssAfter] = used();
console.log(`${process.argv[2]}: ${Math.round((after - before) / 1e6)} MB held, ${Math.round((rssAfter - rssBefore) / 1e6)} MB resident`);
