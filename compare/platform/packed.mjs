// The packed package, installed, in a server runtime: every sentence split, read and set with furigana, and one
// checksum of it all, which must be the same everywhere. Run it from a folder that has the package installed.
// usage: node|bun packed.mjs, or deno run --allow-read --node-modules-dir=manual packed.mjs
import { readFileSync } from "node:fs";
import { openModel, read, rubyHtml, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const sentences = JSON.parse(readFileSync(new URL("sentences.json", import.meta.url), "utf8"));
const model = await openModel(data);
const all = sentences.map((text) => [split(model, text), read(model, text, { script: "latin" }), rubyHtml(model, text)]);
const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(all)));
const checksum = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const runtime = globalThis.Bun ? `Bun ${Bun.version}` : globalThis.Deno ? `Deno ${Deno.version.deno}` : `Node ${process.versions.node}`;
console.log(JSON.stringify({ runtime, sentences: sentences.length, checksum }));
