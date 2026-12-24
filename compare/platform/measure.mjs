// What is measured the same way in a page, a worker and a server runtime.
export async function sha256(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The bytes the arrays of an opened model take, whatever the engine. */
export function arrayBytes(model) {
  const arrays = [model.costs, model.previous, model.next, model.cost, model.kind, ...Object.values(model.trie)];
  return arrays.reduce((sum, a) => sum + a.byteLength, 0);
}

/** Loads the library and the model, splits the first sentence, then every sentence; `root` is where dist/ is. */
export async function measure(root, sentences, name = "m") {
  const start = performance.now();
  const { openModel, split } = await import(`${root}index.js`);
  const { default: data } = await import(`${root}models/${name}.js`);
  const imported = performance.now();
  const model = await openModel(data);
  const opened = performance.now();
  split(model, "今日は東京で友達と映画を見ました。");
  const first = performance.now();
  const all = sentences.map((text) => split(model, text));
  return {
    importMs: imported - start,
    openMs: opened - imported,
    firstSplitMs: first - opened,
    firstWordsMs: first - start,
    arrayBytes: arrayBytes(model),
    checksum: await sha256(JSON.stringify(all)),
    model,
    split,
  };
}
