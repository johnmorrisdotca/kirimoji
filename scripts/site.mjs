// Builds the demo into ./site: the page, its script, the comparison tables and the licence texts. Run after the library
// and its model are built (pnpm run build, pnpm run model).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { FAMILY_WORDS, familyFooter } from "@johnmorrisdotca/kazoku-ui/family-template";
import { build } from "esbuild";
import { inLanguage, pictures, tables } from "./data.mjs";

rmSync("site", { recursive: true, force: true });
mkdirSync("site");
// The family's footer, with its words in both languages for the page to choose from.
const footer = familyFooter({ id: "kirimoji" })
  .replace('<span data-say="foot"></span>', "")
  .replace(/data-say="(\w+)">[^<]*/g, (_, key) => {
    const [english, japanese] = [FAMILY_WORDS.en[key], FAMILY_WORDS.ja[key]].map((text) =>
      text.replaceAll("&", "&amp;"),
    );
    return `data-en="${english}" data-ja="${japanese}">${english}`;
  });
writeFileSync(
  "site/index.html",
  readFileSync("demo/index.html", "utf8").replace("<!--family:footer-->", () => footer),
);
cpSync("demo/demo.css", "site/demo.css");
cpSync("demo/graph.css", "site/graph.css");
writeFileSync(
  "site/tables.json",
  JSON.stringify({
    en: tables.map((table) => inLanguage(table, "en")),
    ja: tables.map((table) => inLanguage(table, "ja")),
    pictures: Object.fromEntries(
      Object.entries(pictures).map(([name, { table, column }]) => [name, { table, column }]),
    ),
  }),
);
const kazoku = readFileSync("node_modules/@johnmorrisdotca/kazoku-ui/LICENSE", "utf8").trim();
writeFileSync(
  "site/licences.txt",
  `${readFileSync("NOTICE.md", "utf8").trim()}\n\n${"-".repeat(72)}\n\nKazoku UI\n\n${kazoku}\n`,
);
writeFileSync("site/.nojekyll", "");
await build({
  entryPoints: [
    { in: "demo/demo.ts", out: "demo" },
    { in: "demo/docs.ts", out: "graphs" },
  ],
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2022",
  minify: true,
  charset: "utf8",
  outdir: "site",
  logLevel: "warning",
});
