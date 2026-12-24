import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("..", import.meta.url).pathname;
const read = (path: string) => readFileSync(`${root}${path}`, "utf8").replace(/\r\n/g, "\n");

describe("the family's standard", () => {
  it("has every item of the list", () => {
    const output = execFileSync(process.execPath, ["scripts/check-standard.mjs"], { cwd: root, encoding: "utf8" });
    expect(output).toContain("has every item");
  });

  it("uses kazoku-ui's check unchanged", () => {
    const hash = createHash("sha256").update(read("scripts/check-standard.mjs")).digest("hex");
    expect(hash).toBe("f27d1ab174c0f1a7dc392af75ff21e7f82b2b0256fe6b78b6af66ade83280931");
  });

  it("gives CITATION.cff the keywords of package.json", () => {
    const listed = [...read("CITATION.cff").matchAll(/^ {2}- "(.+)"$/gm)].map((line) => line[1]);
    expect(listed).toEqual(JSON.parse(read("package.json")).keywords);
  });
});
