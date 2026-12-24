// Plain lines of Japanese from a piece of a Wikipedia dump (wikitext in XML), for counting words. It drops what
// is not running text rather than rendering the markup.
// usage: bunzip2 -c piece.bz2 | node scripts/wiki-text.mjs > data/wiki.txt
import { createInterface } from "node:readline";

const japanese = /[ぁ-ゖァ-ヺ]/u;
let inside = false;
let depth = 0;
for await (let line of createInterface({ input: process.stdin })) {
  if (line.includes("<text ")) {
    inside = true;
    depth = 0;
    line = line.slice(line.indexOf(">", line.indexOf("<text ")) + 1);
  }
  if (!inside) continue;
  if (line.includes("</text>")) {
    inside = false;
    line = line.slice(0, line.indexOf("</text>"));
  }
  // Templates and tables may run over many lines.
  const opened = (line.match(/\{\{|\{\|/g) ?? []).length;
  const closed = (line.match(/\}\}|\|\}/g) ?? []).length;
  const skip = depth > 0 || opened > closed;
  depth = Math.max(0, depth + opened - closed);
  if (skip || /^\s*[|!{=:;*#_[<&-]/u.test(line)) continue;
  const text = line
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/&lt;ref[^&]*?\/&gt;|&lt;ref.*?&lt;\/ref&gt;|&lt;!--.*?--&gt;|&lt;.*?&gt;/g, "")
    .replace(/\[\[(?:[^[\]|]*\|)?([^[\]|]*)\]\]/g, "$1")
    .replace(/\[https?:[^\]]*\]/g, "")
    .replace(/'{2,}|&amp;[a-z]+;|&quot;/g, "")
    .trim();
  if (text.length > 15 && japanese.test(text) && !text.includes("[[")) console.log(text);
}
