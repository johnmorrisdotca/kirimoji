// Fills the tables in the README and the guides, between <!-- bench:NAME --> and <!-- /bench:NAME -->. A block called
// NAME:ja is in Japanese; every block in docs/guides/ja is. One figure in running text stands between <!--f:KEY--> and
// <!--/f-->.
//
//   node scripts/tables.mjs            fill them all
//   node scripts/tables.mjs --check    change nothing, and fail when one is not what the figures give
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { facts, inLanguage, pictures, tables } from "./data.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
/** How many characters a bar has. */
const STEPS = 20;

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

/** What the graph of the download sizes shows, for the README, which cannot hold a graph. */
function downloads() {
  const { table, column } = pictures.size;
  const rows = tables
    .find(({ id }) => id === table)
    .rows.filter(({ cells }) => cells[column].value !== null)
    .sort((a, b) => a.cells[column].value - b.cells[column].value);
  const most = rows.at(-1).cells[column].value;
  return [
    "| Package / パッケージ | Download / ダウンロード | Smaller is better / 小さいほど良い |",
    "| --- | ---: | --- |",
    ...rows.map(({ cells, ours }) => {
      const full = Math.round((cells[column].value / most) * STEPS);
      const mark = ours ? "**" : "";
      return `| ${mark}${cells[0].words}${mark} | ${mark}${cells[column].words}${mark} | \`${"█".repeat(full)}${"░".repeat(STEPS - full)}\` |`;
    }),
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
      const table = id === "download" ? downloads() : markdown(id, japanese ? "ja" : language);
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
