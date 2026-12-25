// Fills the tables in the README and the guides, between <!-- bench:NAME --> and <!-- /bench:NAME -->. A block called
// NAME:ja is in Japanese; every block in docs/guides/ja is. One figure in running text stands between <!--f:KEY--> and
// <!--/f-->.
//
//   node scripts/tables.mjs            fill them all
//   node scripts/tables.mjs --check    change nothing, and fail when one is not what the figures give
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { facts, inLanguage, tables } from "./data.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

export function markdown(id, language) {
  const table = tables.find((one) => one.id === id);
  if (!table) throw new Error(`There is no table called ${id}`);
  const { note, heads, rows } = inLanguage(table, language);
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [
    note,
    "",
    line(heads),
    line(heads.map((_, i) => (typeof rows[0]?.cells[i]?.value === "string" ? "---" : "---:"))),
    ...rows.map(({ cells, ours }) => line(cells.map((one, i) => (ours && i === 0 ? `**${one.words}**` : one.words)))),
  ].join("\n");
}

/** The top of the README, in both languages: the packages that give readings, and what a reader asks first. */
function glance() {
  const { heads, rows } = tables.find(({ id }) => id === "summary");
  const at = (name) => heads.findIndex(([en]) => en.startsWith(name));
  const columns = ["Download", "Memory", "Word segmentation", "Whole sentences"].map(at);
  const line = ({ cells, ours }) =>
    `| ${[0, ...columns].map((column) => (ours ? `**${cells[column].words.replace(/ [★▾]$/, "")}**` : cells[column].words.replace(/ [★▾]$/, ""))).join(" | ")} |`;
  return [
    "| Package / パッケージ | Download / ダウンロード | Memory, MB / メモリ（MB） | Word segmentation (F1), % / 単語の区切り（F1、％） | Sentences read without a mistake, % / 読みがすべて正しい文（％） |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...rows.filter(({ cells }) => cells[at("Whole sentences")].value !== null).map(line),
  ].join("\n");
}

// The README has the summary without the tables that define its measures, so what a note says is below is linked to.
const elsewhere = [
  ["The tables for each measure give", "The [tables for each measure](docs/guides/comparison.md) give"],
  ["under the tables below", "under [the tables for each measure](docs/guides/comparison.md)"],
  ["項目ごとの表にあります", "[項目ごとの表](docs/guides/ja/comparison.md)にあります"],
  ["下の各表の説明にあります", "[各表の説明](docs/guides/ja/comparison.md)にあります"],
];
const linked = (text) => elsewhere.reduce((out, [said, link]) => out.replace(said, link), text);

export const fill = (page, language, away = false) =>
  page
    .replace(/<!-- bench:(\w+)(:ja)? -->[\s\S]*?<!-- \/bench:\1\2 -->/g, (_all, id, japanese = "") => {
      const table = id === "glance" ? glance() : markdown(id, japanese ? "ja" : language);
      const text = away ? linked(table) : table;
      return `<!-- bench:${id}${japanese} -->\n\n${text}\n\n<!-- /bench:${id}${japanese} -->`;
    })
    .replace(/<!--f:([^>]+?)-->[\s\S]*?<!--\/f-->/g, (_all, key) => {
      if (!(key in facts)) throw new Error(`There is no figure called ${key}`);
      return `<!--f:${key}-->${facts[key]}<!--/f-->`;
    });

export const pages = () => [
  ["README.md", "en"],
  ...[
    ["docs/guides", "en"],
    ["docs/guides/ja", "ja"],
  ].flatMap(([folder, language]) =>
    readdirSync(ROOT + folder)
      .filter((file) => file.endsWith(".md"))
      .map((file) => [`${folder}/${file}`, language]),
  ),
];

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes("--check");
  const old = [];
  for (const [page, language] of pages()) {
    const before = readFileSync(ROOT + page, "utf8");
    const filled = fill(before, language, page === "README.md");
    if (filled === before) continue;
    old.push(page);
    if (!check) writeFileSync(ROOT + page, filled);
  }
  if (check && old.length) {
    console.error(`Not what the figures give: ${old.join(", ")}. Run node scripts/tables.mjs`);
    process.exitCode = 1;
  } else console.log(old.length ? `Filled ${old.join(", ")}` : "Every table is what the figures give");
}
