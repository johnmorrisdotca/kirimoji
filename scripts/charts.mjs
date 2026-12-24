// Draws the graphs in docs/images from compare/figures.json: <name>.svg in English and <name>.ja.svg in Japanese.
//
//   node scripts/charts.mjs            draw them all
//   node scripts/charts.mjs --check    change nothing, and fail when one is not what the figures give
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inLanguage, tables } from "./data.mjs";

const IMAGES = fileURLToPath(new URL("../docs/images/", import.meta.url));
const WIDTH = 480;
const EDGE = 20;
const STYLE =
  ":root{--surface:#fbf8f1;--ink:#1f2320;--rule:#d3ccbb;--one:#12704a;--other:#8b8e85}@media (prefers-color-scheme:dark){:root{--surface:#1d201e;--ink:#ece8dc;--rule:#454943;--one:#2b8a63;--other:#85877f}}text{font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Hiragino Sans','Noto Sans JP',Meiryo,sans-serif;fill:var(--ink);font-size:15px}.surface{fill:var(--surface)}.one{fill:var(--one)}.other{fill:var(--other)}.title{font-size:20px;font-weight:700}.ours{font-weight:700}";

const safe = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Each graph: one column of one table, longest or shortest first.
const graphs = {
  size: {
    table: "borders",
    column: 2,
    lower: true,
    title: ["Download: smaller is better", "ダウンロード：小さいほど良い"],
  },
  borders: {
    table: "borders",
    column: 4,
    title: ["Word segmentation F1, GSD, numbers joined (%)", "単語の区切り：GSD、数字まとめ（％）"],
  },
  sentences: {
    table: "sentences",
    column: 2,
    title: ["Whole test sentences read correctly, without digits (%)", "文全体を正しく読めた割合：テスト用、数字なし（％）"],
  },
  speed: { table: "speed", column: 2, title: ["Splitting long text, characters a second", "長い文章の分割（文字/秒）"] },
};

function draw(graph, language) {
  const table = inLanguage(
    tables.find((one) => one.id === graph.table),
    language,
  );
  const title = graph.title[language === "ja" ? 1 : 0];
  const rows = table.rows
    .map(({ cells, ours }) => ({ name: cells[0].words, ours, ...cells[graph.column] }))
    .filter((one) => one.value !== null)
    .sort((a, b) => (graph.lower ? a.value - b.value : b.value - a.value));
  const most = Math.max(...rows.map((one) => one.value));
  const step = 40;
  const top = 56;
  const height = top + rows.length * step + 8;
  const bars = rows
    .map((one, i) => {
      const y = top + i * step;
      const long = Math.max(2, ((WIDTH - 2 * EDGE) * one.value) / most);
      const bold = one.ours ? ' class="ours"' : "";
      return `<text x="${EDGE}" y="${y + 12}"${bold}>${safe(one.name)}</text><text x="${WIDTH - EDGE}" y="${y + 12}" text-anchor="end"${bold}>${safe(one.words)}</text><rect x="${EDGE}" y="${y + 19}" width="${long.toFixed(1)}" height="10" rx="3" class="${one.ours ? "one" : "other"}"/>`;
    })
    .join("");
  const said = rows.map((one) => `${one.name}: ${one.words}`).join("; ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH * 1.25}" height="${height * 1.25}" lang="${language}" role="img" aria-labelledby="title desc"><title id="title">${safe(title)}</title><desc id="desc">${safe(said)}</desc><style>${STYLE}</style><rect width="${WIDTH}" height="${height}" class="surface"/><text x="${EDGE}" y="32" class="title">${safe(title)}</text>${bars}</svg>\n`;
}

const check = process.argv.includes("--check");
mkdirSync(IMAGES, { recursive: true });
const old = [];
for (const [name, graph] of Object.entries(graphs)) {
  for (const language of ["en", "ja"]) {
    const file = `${name}${language === "ja" ? ".ja" : ""}.svg`;
    const svg = draw(graph, language);
    if (existsSync(IMAGES + file) && readFileSync(IMAGES + file, "utf8") === svg) continue;
    old.push(file);
    if (!check) writeFileSync(IMAGES + file, svg);
  }
}
if (check && old.length) {
  console.error(`Not what the figures give: ${old.join(", ")}. Run node scripts/charts.mjs`);
  process.exitCode = 1;
} else console.log(old.length ? `Drew ${old.join(", ")}` : "Every graph is what the figures give");
