// The page in three engines, and again as a phone. Only Chromium can slow its processor, so only its phone is slow.
// usage: PLAYWRIGHT=<folder of @playwright/test> node platform/browsers.mjs [port]
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { serve } from "./server.mjs";

const { chromium, firefox, webkit, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const port = Number(process.argv[2] ?? 9426);
const server = await serve(port);
const runs = [
  ["Chromium", chromium, {}],
  ["Chromium, Pixel 7, processor 4x slower", chromium, devices["Pixel 7"], 4],
  ["Firefox", firefox, {}],
  ["WebKit", webkit, {}],
  ["WebKit, iPhone 15", webkit, devices["iPhone 15"]],
];
const results = {};
for (const [name, engine, device, slow] of runs) {
  const browser = await engine.launch();
  const context = await browser.newContext(device);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let devtools;
  if (engine === chromium) {
    devtools = await context.newCDPSession(page);
    if (slow) await devtools.send("Emulation.setCPUThrottlingRate", { rate: slow });
  }
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.run);
  const memory = async () => {
    await devtools.send("HeapProfiler.collectGarbage");
    const { usedSize, backingStorageSize = 0 } = await devtools.send("Runtime.getHeapUsage");
    return usedSize + backingStorageSize;
  };
  const before = devtools && (await memory());
  if (devtools) {
    await page.evaluate(async () => {
      const { openModel } = await import("/dist/index.js");
      window.kept = await openModel((await import("/dist/models/m.js")).default);
    });
  }
  const modelMemory = devtools && (await memory()) - before;
  await page.reload();
  await page.waitForFunction(() => window.run);
  results[name] = { version: browser.version(), ...(await page.evaluate(() => window.run())), modelMemory, errors };
  console.log(name, JSON.stringify(results[name]));
  await browser.close();
}
server.close();
mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
writeFileSync(new URL("../results/browsers.json", import.meta.url), JSON.stringify(results, null, 1));
