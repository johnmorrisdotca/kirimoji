// The docs builder writes the job of docs/site.json, in English, into every title. The Japanese pages get it in Japanese.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const folder = fileURLToPath(new URL("../site/docs/ja/", import.meta.url));
const { job } = JSON.parse(readFileSync(new URL("../docs/site.json", import.meta.url), "utf8"));
for (const file of readdirSync(folder, { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const page = readFileSync(folder + file, "utf8");
  if (page.includes(`— ${job}`)) writeFileSync(folder + file, page.replaceAll(`— ${job}`, "— 日本語の単語"));
}
