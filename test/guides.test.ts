import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The examples of the guides, run as they are written, against this package and the one moved from. The lines that
// start //> are what an example prints. Built code and a model are needed: pnpm run build, pnpm run model.
const root = new URL("..", import.meta.url).pathname;
const built = existsSync(`${root}dist/models/m.js`);

function examples(guide: string): { setup: string; code: string; prints: string[] }[] {
  const blocks = [...readFileSync(`${root}docs/guides/${guide}.md`, "utf8").matchAll(/^```js( setup)?(?: no-run)?\n(.*?)^```$/gms)];
  const setup = blocks.filter((block) => block[1]).map((block) => block[2] as string);
  return blocks
    .filter((block) => !block[1])
    .map((block) => ({
      setup: setup.join("\n"),
      code: block[2] as string,
      prints: [...(block[2] as string).matchAll(/^\/\/> ?(.*)$/gm)].map((line) => line[1] as string),
    }));
}

const guides = ["getting-started", "readings", "from-kuromoji", "from-kuroshiro"];

describe.skipIf(!built).each([...guides, ...guides.map((name) => `ja/${name}`)])("the guide %s", (guide) => {
  it.each(examples(guide))("prints what it says it prints (%#)", ({ setup, code, prints }) => {
    const output = execFileSync(process.execPath, ["--input-type=module"], {
      input: `${setup}\n${code}`,
      cwd: root,
      encoding: "utf8",
    });
    expect(output.trimEnd().split("\n")).toEqual(prints);
  });
});
