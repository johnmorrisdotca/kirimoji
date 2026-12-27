#!/usr/bin/env node
import { createReadStream, readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";

const help = `Usage: kirimoji [--json] [file ...]

Splits Japanese text (UTF-8) into words, line by line.
With no file, reads standard input.

  --json     one JSON array of words for each input line
  --help     show this help
  --version  show the version
`;

// A reader that stops early, as `head` does, is not an error.
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit();
  throw error;
});

async function main() {
  const { values, positionals: files } = parseArgs({
    options: { json: { type: "boolean" }, help: { type: "boolean" }, version: { type: "boolean" } },
    allowPositionals: true,
  });
  if (values.version) {
    const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    process.stdout.write(`${version}\n`);
    return;
  }
  if (values.help || (files.length === 0 && process.stdin.isTTY)) {
    process.stdout.write(help);
    return;
  }

  const { openModel, split } = await import("../dist/index.js");
  const { default: data } = await import("../dist/models/m.js");
  const model = await openModel(data);
  const words = (line) => {
    const found = split(model, line.replace(/\r$/, ""))
      .map((word) => word.surface)
      .filter((surface) => surface.trim() !== "");
    return values.json ? JSON.stringify(found) : found.join(" ");
  };
  const write = async (text) => {
    if (!process.stdout.write(text)) await new Promise((resolve) => process.stdout.once("drain", resolve));
  };

  // Set when a file ended with no newline, so the next file's words start on a line of their own.
  let open = false;
  for (const file of files.length ? files : [undefined]) {
    const decoder = new TextDecoder();
    let rest = "";
    try {
      for await (const chunk of file === undefined ? process.stdin : createReadStream(file)) {
        const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
        rest = lines.pop();
        for (const line of lines) {
          await write(`${open ? "\n" : ""}${words(line)}\n`);
          open = false;
        }
      }
    } catch (error) {
      if (!error.syscall) throw error;
      const reason = error.code === "ENOENT" ? "no such file" : error.code;
      process.stderr.write(`kirimoji: ${file ?? "standard input"}: ${reason}\n`);
      process.exitCode = 1;
      continue;
    }
    rest += decoder.decode();
    if (rest !== "") {
      await write(`${open ? "\n" : ""}${words(rest)}`);
      open = true;
    }
  }
}

main().catch((error) => {
  const unknown = error.code?.startsWith("ERR_PARSE_ARGS");
  process.stderr.write(`kirimoji: ${error.message}\n`);
  process.exitCode = unknown ? 2 : 1;
});
