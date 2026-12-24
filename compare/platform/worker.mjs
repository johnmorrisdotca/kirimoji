import { measure, sha256 } from "./measure.mjs";

let opened;
self.onmessage = async ({ data }) => {
  if (data.sentences) {
    opened = await measure("/dist/", data.sentences);
    self.postMessage({ checksum: opened.checksum });
  } else {
    const words = opened.split(opened.model, data.long);
    // Only the surfaces go back, so that the figure is the splitting and not the copying of every field.
    self.postMessage({ sum: await sha256(JSON.stringify(words.map((w) => w.surface))) });
  }
};
