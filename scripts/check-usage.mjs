// Packs the package as npm would, puts it beside a copy of the examples, and runs, type-checks or bundles every one. The
// two pages are opened in a browser; the CDN's address is answered with the packed files.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import process from "node:process";
import { chromium, expect } from "@playwright/test";
import { build } from "esbuild";

const name = "@johnmorrisdotca/kirimoji";
const usage = resolve(".usage");
const home = join(usage, "node_modules", name);
const at = (...parts) => join(usage, "examples", ...parts);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
const site = "https://app.test";
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const cdn = `https://cdn.jsdelivr.net/npm/${name}@${version}/`;
const failures = [];

async function step(what, run) {
  try {
    await run();
    console.log(`ok   ${what}`);
  } catch (error) {
    failures.push(what);
    console.error(`FAIL ${what}\n${error.stdout || error.stack || error}`);
  }
}

rmSync(usage, { recursive: true, force: true });
mkdirSync(home, { recursive: true });
const [{ filename }] = JSON.parse(
  execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", usage], { encoding: "utf8" }),
);
execFileSync("tar", ["-xzf", join(usage, filename), "-C", home, "--strip-components=1"]);
cpSync("examples", at(), { recursive: true });
writeFileSync(join(usage, "package.json"), '{ "type": "module" }');

// The lines that start "// " in an example are what it prints.
for (const file of ["words.mjs", "furigana.mjs"]) {
  await step(`node/${file}`, () => {
    const promised = readFileSync(at("node", file), "utf8")
      .split("\n")
      .filter((line) => line.startsWith("// "))
      .map((line) => line.slice(3));
    const { stdout, stderr } = spawnSync(process.execPath, [at("node", file)], { cwd: usage, encoding: "utf8" });
    assert.equal(stderr, "");
    assert.deepEqual(stdout.trim().split("\n"), promised);
  });
}

for (const [module, moduleResolution] of [
  ["nodenext", "nodenext"],
  ["esnext", "bundler"],
]) {
  await step(`typescript/index.ts (${moduleResolution})`, () => {
    const file = join(usage, "tsconfig.json");
    writeFileSync(
      file,
      JSON.stringify({
        compilerOptions: {
          module,
          moduleResolution,
          target: "es2022",
          lib: ["es2023", "dom"],
          types: [],
          strict: true,
          noEmit: true,
        },
        files: ["examples/typescript/index.ts"],
      }),
    );
    execFileSync(process.execPath, [resolve("node_modules/typescript/bin/tsc"), "-p", file], { encoding: "utf8" });
  });
}

await step("vite/main.js bundles with no setting", () =>
  build({
    entryPoints: [at("vite", "main.js")],
    bundle: true,
    splitting: true,
    format: "esm",
    outdir: at("vite", "out"),
    logLevel: "silent",
  }),
);

const browser = await chromium.launch();
async function open(path) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    const url = route.request().url();
    const file = url.startsWith(cdn) ? join(home, url.slice(cdn.length)) : join(at(), url.slice(site.length));
    return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)], headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto(`${site}/${path}`);
  return { page, errors };
}
for (const [what, path] of [
  ["browser/index.html, with a script tag", "browser/index.html"],
  ["vite/index.html, bundled", "vite/index.html"],
]) {
  await step(what, async () => {
    if (path.startsWith("vite")) {
      const html = readFileSync(at("vite", "index.html"), "utf8").replace("./main.js", "./out/main.js");
      writeFileSync(at("vite", "index.html"), html);
    }
    const { page, errors } = await open(path);
    await expect(page.locator("#out ruby").first()).toBeVisible({ timeout: 30_000 });
    assert.deepEqual(errors, []);
    await page.close();
  });
}
await browser.close();

rmSync(usage, { recursive: true, force: true });
if (failures.length) {
  console.error(`${failures.length} failed: ${failures.join(", ")}`);
  process.exit(1);
}
