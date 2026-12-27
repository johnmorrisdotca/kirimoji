import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const built = existsSync(join(root, "dist/index.js")) && existsSync(join(root, "dist/models/m.js"));
const command = join(root, "bin/kirimoji.mjs");

const run = (args: string[], input = "") =>
  spawnSync(process.execPath, [command, ...args], { input, encoding: "utf8" });

describe.skipIf(!built)("the kirimoji command", () => {
  const folder = mkdtempSync(join(tmpdir(), "kirimoji-"));
  const file = (name: string, text: string) => {
    writeFileSync(join(folder, name), text);
    return join(folder, name);
  };
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it("splits files in order, keeping a line break between them", () => {
    const one = file("one.txt", "東京に行った");
    const two = file("two.txt", "本を読む\n");
    expect(run([one, two]).stdout).toBe("東京 に 行っ た\n本 を 読む\n");
    expect(run([one]).stdout).toBe("東京 に 行っ た");
  });

  it("splits standard input, keeping empty lines and dropping CR and spaces", () => {
    const result = run([], "東京に行った\r\n\r\n本を 読む\r\n");
    expect(result.stdout).toBe("東京 に 行っ た\n\n本 を 読む\n");
    expect(result.status).toBe(0);
  });

  it("writes one JSON array for each line", () => {
    expect(run(["--json"], "本を読む\n\n").stdout).toBe('["本","を","読む"]\n[]\n');
  });

  it("joins a character cut between two chunks", async () => {
    const child = spawn(process.execPath, [command]);
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    const bytes = Buffer.from("本を読む\n");
    child.stdin.write(bytes.subarray(0, 1));
    setTimeout(() => child.stdin.end(bytes.subarray(1)), 500);
    await new Promise((resolve) => child.on("close", resolve));
    expect(out).toBe("本 を 読む\n");
  });

  it("reports a missing file and still reads the others", () => {
    const result = run([join(folder, "none.txt"), file("three.txt", "本を読む\n")]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("none.txt: no such file");
    expect(result.stdout).toBe("本 を 読む\n");
  });

  it("refuses an unknown option", () => {
    const result = run(["--colour"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("--colour");
  });

  it("shows its help and version", () => {
    expect(run(["--help"]).stdout).toContain("Usage: kirimoji");
    const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(run(["--version"]).stdout).toBe(`${version}\n`);
  });

  it("stops quietly when its output is closed", async () => {
    const child = spawn(process.execPath, [command, file("long.txt", "本を読む\n".repeat(50_000))]);
    let errors = "";
    child.stderr.on("data", (chunk) => (errors += chunk));
    child.stdout.once("data", () => child.stdout.destroy());
    const status = await new Promise((resolve) => child.on("close", resolve));
    expect(errors).toBe("");
    expect(status).toBe(0);
  });
});
