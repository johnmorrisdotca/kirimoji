// The same measures in a server runtime. usage: node|bun|deno run -A platform/runtimes.mjs
import { readFileSync } from "node:fs";
import { measure } from "./measure.mjs";

const sentences = JSON.parse(readFileSync(new URL("sentences.json", import.meta.url), "utf8"));
const { model, split, ...out } = await measure(new URL("../../dist/", import.meta.url).href, sentences);
const name = globalThis.Bun ? `Bun ${Bun.version}` : globalThis.Deno ? `Deno ${Deno.version.deno}` : `Node ${process.version}`;
console.log(name, JSON.stringify(out));
