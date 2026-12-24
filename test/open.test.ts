import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { openModel } from "../src/open.js";

describe("openModel", () => {
  const other = new TextEncoder().encode('\x0c\x00\x00\x00{"format":0}');

  it("decompresses a gzip file and its base64 text before reading it", async () => {
    const compressed = gzipSync(other);
    await expect(openModel(compressed)).rejects.toThrow("not a model file");
    await expect(openModel(compressed.toString("base64"))).rejects.toThrow("not a model file");
    await expect(openModel(other)).rejects.toThrow("not a model file");
  });
});
