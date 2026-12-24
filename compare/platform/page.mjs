// Runs in the page: the measures of measure.mjs, then a long text on the page itself, by sentences with a pause
// between them, and in a worker, with the longest time the page could not answer in each.
import { measure, sha256 } from "./measure.mjs";

/** The longest gap between two ticks of a 4 ms timer while `work` runs. */
async function longestPause(work) {
  let last = performance.now();
  let longest = 0;
  const tick = () => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
  };
  const timer = setInterval(tick, 4);
  await new Promise((done) => setTimeout(done, 50));
  longest = 0;
  last = performance.now();
  const start = last;
  const result = await work();
  const ms = performance.now() - start;
  await new Promise((done) => setTimeout(done, 20));
  clearInterval(timer);
  return { ms, pauseMs: longest, result };
}

window.run = async () => {
  const sentences = await (await fetch("sentences.json")).json();
  let long = "";
  while (long.length < 100_000) long += `${sentences[long.length % sentences.length]}。`;
  const { model, split, ...out } = await measure("/dist/", sentences);
  out.longLength = long.length;

  const whole = await longestPause(() => split(model, long));
  out.whole = { ms: whole.ms, pauseMs: whole.pauseMs };
  const wholeSum = await sha256(JSON.stringify(whole.result.map((w) => w.surface)));

  const parts = long.match(/[^。]*。?/gu).filter(Boolean);
  const pieces = await longestPause(async () => {
    const words = [];
    let since = performance.now();
    for (const part of parts) {
      for (const word of split(model, part)) words.push(word.surface);
      if (performance.now() - since > 16) {
        await new Promise((done) => setTimeout(done));
        since = performance.now();
      }
    }
    return words;
  });
  out.bySentence = { ms: pieces.ms, pauseMs: pieces.pauseMs, same: (await sha256(JSON.stringify(pieces.result))) === wholeSum };

  const worker = new Worker("worker.mjs", { type: "module" });
  const ask = (message) =>
    new Promise((done, fail) => {
      worker.onmessage = (event) => done(event.data);
      worker.onerror = (event) => fail(new Error(event.message));
      worker.postMessage(message);
    });
  const open = await longestPause(() => ask({ sentences }));
  const split_ = await longestPause(() => ask({ long }));
  out.worker = {
    openMs: open.ms,
    openPauseMs: open.pauseMs,
    longMs: split_.ms,
    pauseMs: split_.pauseMs,
    checksum: open.result.checksum,
    same: split_.result.sum === wholeSum,
  };
  worker.terminate();

  // What happens without DecompressionStream: a plain message, and the bytes already decompressed still open.
  const { openModel } = await import("/dist/index.js");
  const { default: data } = await import("/dist/models/m.js");
  out.decompressionStream = typeof DecompressionStream;
  const real = globalThis.DecompressionStream;
  globalThis.DecompressionStream = undefined;
  out.without = await openModel(data).then(() => "opened", (error) => error.message);
  globalThis.DecompressionStream = real;
  out.plainBytes = (await openModel(await (await fetch("/m.bin")).arrayBuffer())).words;
  return out;
};
