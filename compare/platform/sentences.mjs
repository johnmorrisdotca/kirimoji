// The test sentences of every platform: the everyday test's, and a few that try the edges (widths, emoji, Latin).
// usage: node platform/sentences.mjs  (writes platform/sentences.json)
import { readFileSync, writeFileSync } from "node:fs";

const marked = ["dev", "unseen"].flatMap((part) =>
  readFileSync(new URL(`../everyday/${part}.tsv`, import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t")[1].replace(/\{([^|}]+)\|[^}]*\}/gu, "$1")),
);
const edges = [
  "ﾃﾞｰﾀを 1,500円で買った😀。",
  "iPhone15とWi-Fiの設定（ｖｅｒ．２）",
  "𠮷野家で𩸽を食べた…！？",
  "二〇二六年の三〇五号室、一、二年。",
  "すもももももももものうち",
];
writeFileSync(new URL("sentences.json", import.meta.url), JSON.stringify([...marked, ...edges]));
