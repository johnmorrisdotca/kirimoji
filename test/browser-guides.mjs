// The pages of the guides, opened in a browser: each html block is served as written and must show what the guide says.
// usage: PLAYWRIGHT=<path of @playwright/test> node test/browser-guides.mjs [port]
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const port = Number(process.argv[2] ?? 9427);
const expected = {
  "from-kuromoji": "東京 | へ | 行く",
  "from-kuroshiro": "とうきょうへいく",
};
const pages = new Map();
for (const guide of Object.keys(expected)) {
  const text = readFileSync(`${root}docs/guides/${guide}.md`, "utf8");
  for (const [, name, html] of text.matchAll(/^```html (\S+)\n(.*?)^```$/gms)) {
    pages.set(`/${guide}/${name}`, `<!doctype html><meta charset="utf-8"><body>\n${html}`);
  }
}
const types = { ".js": "text/javascript", ".json": "application/json" };
const server = createServer((request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const page = pages.get(path);
  if (page) return response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(page);
  try {
    const file = join(root, normalize(path));
    // The dictionary files are sent as they are: kuromoji decompresses them itself.
    response.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
const browser = await chromium.launch();
let failed = 0;
for (const path of pages.keys()) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}${path}`);
  const wanted = expected[path.split("/")[1]];
  const shown = await page
    .waitForFunction((text) => document.body.textContent.includes(text), wanted, { timeout: 30_000 })
    .then(() => true)
    .catch(() => false);
  if (!shown) failed++;
  console.log(shown ? "ok " : "NOT", path, errors.join("; "));
  await page.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
