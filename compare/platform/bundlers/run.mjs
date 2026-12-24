// Builds app.js with each tool as it comes, with no configuration file and no plugin, and reads each page in three
// engines. Run in a folder of its own that has the packed package, vite, webpack, webpack-cli and esbuild.
// usage: PLAYWRIGHT=<folder of @playwright/test> node run.mjs <platform folder>
import { execSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium, firefox, webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const { serve } = await import(`${process.argv[2]}/server.mjs`);
const source = `${process.argv[2]}/bundlers/app.js`;
const page = (script) => `<!doctype html>\n<meta charset="utf-8">\n<body>\n<script type="module" src="${script}"></script>\n`;
const sh = (command, cwd) => execSync(command, { cwd, stdio: "pipe" }).toString();
const bin = `${process.cwd()}/node_modules/.bin`;

const folder = (name) => {
  mkdirSync(`${name}/src`, { recursive: true });
  return `${process.cwd()}/${name}`;
};
const sizes = (dir) =>
  Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => [f, statSync(`${dir}/${f}`).size]));
const built = {};

const vite = folder("vite");
copyFileSync(source, `${vite}/src/app.js`);
writeFileSync(`${vite}/index.html`, page("/src/app.js"));
sh(`${bin}/vite build`, vite);
built["Vite build"] = sizes(`${vite}/dist/assets`);

const webpack = folder("webpack");
copyFileSync(source, `${webpack}/src/index.js`);
sh(`${bin}/webpack --mode production`, webpack);
writeFileSync(`${webpack}/dist/index.html`, page("main.js").replace(' type="module"', " defer"));
built.webpack = sizes(`${webpack}/dist`);

const esbuild = folder("esbuild");
copyFileSync(source, `${esbuild}/src/app.js`);
sh(`${bin}/esbuild src/app.js --bundle --minify --outfile=dist/app.js`, esbuild);
writeFileSync(`${esbuild}/dist/index.html`, page("app.js"));
built.esbuild = sizes(`${esbuild}/dist`);

// A page with no build: the package's files as a CDN would serve them, named in an import map.
const cdn = folder("cdn");
sh(`rm -rf ${cdn}/kirimoji && cp -RL node_modules/@johnmorrisdotca/kirimoji ${cdn}/kirimoji`);
copyFileSync(source, `${cdn}/app.js`);
const map = {
  imports: {
    "@johnmorrisdotca/kirimoji": "/kirimoji/dist/index.js",
    "@johnmorrisdotca/kirimoji/models/m": "/kirimoji/dist/models/m.js",
  },
};
writeFileSync(`${cdn}/index.html`, page("app.js").replace("<body>", `<script type="importmap">${JSON.stringify(map)}</script>\n<body>`));

const dev = spawn(`${bin}/vite`, ["--port", "9431", "--strictPort", "--host", "127.0.0.1"], { cwd: vite, stdio: "pipe" });
const servers = [await serve(9427, `${vite}/dist`), await serve(9428, `${webpack}/dist`), await serve(9429, `${esbuild}/dist`), await serve(9430, cdn)];
await new Promise((done) => dev.stdout.on("data", (text) => String(text).includes("9431") && done()));
const pages = { "Vite build": 9427, "Vite dev": 9431, webpack: 9428, esbuild: 9429, "plain page": 9430 };
const results = { built };
for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await type.launch();
  for (const [name, port] of Object.entries(pages)) {
    const tab = await browser.newPage();
    const errors = [];
    tab.on("pageerror", (error) => errors.push(error.message));
    await tab.goto(`http://127.0.0.1:${port}/`);
    const text = await tab
      .waitForFunction(() => document.body.textContent.includes("|") && document.body.textContent, null, { timeout: 30000 })
      .then((handle) => handle.jsonValue(), () => `FAILED ${errors.join("; ")}`);
    results[`${name}, ${engine}`] = text.trim();
    await tab.close();
  }
  await browser.close();
}
dev.kill();
for (const server of servers) server.close();
console.log(JSON.stringify(results, null, 1));
