// Each model as a module of its own, so that a bundler carries it with no setting: `import` is all it has to
// understand. The text is the gzip file in base64; a server's own compression takes most of the third it adds.
// usage: node scripts/wrap-model.mjs [name ...]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const names = process.argv.slice(2).length ? process.argv.slice(2) : ["m", "m1", "s"];
mkdirSync("dist/models", { recursive: true });
for (const name of names) {
  const text = readFileSync(`models/${name}.bin.gz`).toString("base64");
  writeFileSync(`dist/models/${name}.js`, `export default "${text}";\n`);
  writeFileSync(`dist/models/${name}.d.ts`, "declare const data: string;\nexport default data;\n");
}
