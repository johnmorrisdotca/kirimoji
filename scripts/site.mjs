// Builds the demo into ./site: the page, its script, the comparison tables and the licence texts. Run after the library
// and its model are built (pnpm run build, pnpm run model).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import process from "node:process";
import {
  FAMILY_SCRIPT,
  familyFooter,
  familyHeader,
  familyUnreviewed,
  withFamilyTabs,
} from "@johnmorrisdotca/kazoku-ui/family-template";
import { build } from "esbuild";
import { inLanguage, pictures, tables } from "./data.mjs";

rmSync("site", { recursive: true, force: true });
mkdirSync("site");
const id = "kirimoji";
const cards = process.env.FAMILY_CARDS;
const parts = {
  header: familyHeader({
    id,
    links: [
      { href: "docs/", say: "docs" },
      { href: "api.html", say: "api" },
    ],
  }),
  unreviewed: familyUnreviewed({ id }),
  footer: familyFooter({
    id,
    credits: "Dictionary: UniDic-mecab 2.1.2 (BSD).",
    creditsJa: "辞書：UniDic-mecab 2.1.2（BSD）。",
    creditsHref: "licences.txt",
    cards,
  }),
  script: `<script>${FAMILY_SCRIPT}</script>`,
};
writeFileSync(
  "site/index.html",
  withFamilyTabs(
    readFileSync("demo/index.html", "utf8").replace(/<!--family:([a-z]+)-->/g, (whole, key) => parts[key] ?? whole),
    { id, docs: "docs/", api: "api.html", cards },
  ),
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
