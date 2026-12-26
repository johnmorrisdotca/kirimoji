// The Rust crate against the TypeScript version: the same words, readings, forms, parts of speech, furigana and Latin
// letters for every text, at the same places. Real sentences from data/, made-up and broken text.
//
// usage: node scripts/rust-equal.mjs [--jobs 8] [--model m] [--limit n] [--work dir] [--seed n]
// needs: pnpm build, the models, and `cargo build --release --example dump` in rust/.
import { execFile, execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip, gunzipSync } from "node:zlib";

const root = new URL("../", import.meta.url).pathname;
const option = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? fallback : process.argv[at + 1];
};

/** Everything the package says of one text, in the form rust/examples/dump.rs writes it. */
function sayer(api, model) {
  const { split, read, readings, furigana, rubyHtml, wordsAt } = api;
  return (text) => {
    let said = "";
    for (const units of ["short", "long"]) {
      const words = split(model, text, { units });
      for (const w of words) {
        said += `${w.surface}|${w.start}|${w.end}|${w.reading ?? ""}|${w.base}|${w.pos}|${w.known}\x1f`;
      }
      said += "\x1e";
      for (const script of ["hiragana", "katakana", "latin"]) said += `${read(text, words, { script })}\x1e`;
      for (const p of readings(text, words, { script: "latin" })) {
        said += `${p.start}|${p.end}|${p.text}|${p.space}\x1f`;
      }
      said += "\x1e";
      const parts = furigana(text, words);
      for (const p of parts) said += `${p.text}|${p.start}|${p.end}|${p.reading ?? ""}\x1f`;
      said += `\x1e${rubyHtml(parts)}\x1e`;
    }
    let offset = 0;
    let n = 0;
    for (const c of text) {
      if (n % 5 === 0 && n < 20) {
        for (const c of wordsAt(model, text, offset)) said += `${c.surface}|${c.reading}|${c.cost}\x1f`;
        said += "\x1e";
      }
      offset += c.length;
      n++;
    }
    const line = said.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll("\r", "\\r");
    // What a process writes: a lone half of a pair, which TypeScript can make of broken text, becomes U+FFFD.
    return Buffer.from(line, "utf8").toString("utf8");
  };
}

async function shard(file, modelName) {
  const api = await import(join(root, "dist/index.js"));
  const path = join(root, `models/${modelName}.bin.gz`);
  const say = sayer(api, api.readModel(gunzipSync(readFileSync(path))));
  const texts = readFileSync(file, "utf8").split("\n").filter((l) => l !== "-" && l !== "");
  const theirs = execFileSync(join(root, "rust/target/release/examples/dump"), [path], {
    input: `${texts.join("\n")}\n`,
    maxBuffer: 1 << 30,
  })
    .toString("utf8")
    .split("\n");
  let different = 0;
  const first = [];
  let words = 0;
  for (const [i, hex] of texts.entries()) {
    const text = Buffer.from(hex, "hex").toString("utf8");
    const ours = say(text);
    words += ours.split("\x1f").length;
    if (ours === theirs[i]) continue;
    different++;
    if (first.length < 3) {
      let at = 0;
      while (ours[at] === theirs[i]?.[at]) at++;
      first.push({ text: text.slice(0, 200), ts: ours.slice(Math.max(0, at - 80), at + 80), rust: theirs[i]?.slice(Math.max(0, at - 80), at + 80) });
    }
  }
  console.log(JSON.stringify({ texts: texts.length, different, first, words }));
}

// ---- the texts ----

async function* lines(path) {
  const stream = createReadStream(path);
  yield* createInterface({ input: path.endsWith(".gz") ? stream.pipe(createGunzip()) : stream, crlfDelay: Infinity });
}

async function real(limit) {
  const data = join(root, "data");
  const out = { tatoeba: [], news: [], aozora: [], wiki: [], blogs: [] };
  for await (const line of lines(join(data, "tatoeba.tsv"))) out.tatoeba.push(line.split("\t")[2] ?? "");
  for (const file of ["gsd/dev.conllu", "gsd/test.conllu", "pud/test.conllu"]) {
    for await (const line of lines(join(data, file))) if (line.startsWith("# text = ")) out.news.push(line.slice(9));
  }
  const every = async (path, step, most, into) => {
    let n = 0;
    for await (const line of lines(path)) {
      if (n++ % step === 0 && line) into.push(line.slice(0, 600));
      if (into.length >= most) break;
    }
  };
  await every(join(data, "aozora.txt"), 3, 60000, out.aozora);
  await every(join(data, "wiki.txt"), 7, 40000, out.wiki);
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
  for (const file of walk(join(data, "knbc/corpus1"))) {
    let text = "";
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (line === "EOS") {
        if (text) out.blogs.push(text);
        text = "";
      } else if (line && !/^[#*+@]/.test(line)) text += line.split(" ")[0];
    }
  }
  if (limit) for (const list of Object.values(out)) list.length = Math.min(list.length, limit);
  return out;
}

function made(sentences, count, seed) {
  let state = seed;
  const next = (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * n);
  };
  const pick = (list) => list[next(list.length)];
  // Every Japanese word the rules name, so that each rule meets every neighbour.
  const ruled = [];
  for (const file of ["everyday.ts", "numbers.ts", "read.ts", "long.ts", "furigana.ts", "split.ts", "latin.ts"]) {
    for (const [word] of readFileSync(join(root, "src", file), "utf8").matchAll(/[ぁ-ヿ㐀-鿿々〆ヶ０-９]+/g)) ruled.push(word);
  }
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i));
  const pools = [
    range(0x3041, 0x3096),
    range(0x30a1, 0x30fc),
    Array.from(new Set(sentences.slice(0, 3000).join(""))),
    range(0x21, 0x7e),
    range(0xff10, 0xff5a),
    range(0xff61, 0xff9f),
    ["ﾞ", "ﾟ", "ﾊ", "ﾋ", "ｳ", "ｶ", "゙", "゚", "́", "̈", "︀", "︎", "️", "\u{E0100}", "⃣", "‍", "̣", "̂", "゛"],
    ["1", "2", "3", "４", "10", "100", "0", "〇", "○", "◯", "一", "二", "三", "六", "八", "十", "百", "千", "万", "億", "兆", ",", ".", "，", "．", "、"],
    ["本", "匹", "杯", "分", "人", "日", "日間", "月", "年", "歳", "才", "時", "つ", "切れ", "号室", "%", "％", "円", "階", "軒", "足", "何", "曜", "者", "の"],
    [" ", "　", "\n", "\r", "\t", " ", " ", " ", "﻿", " ", "\u0085", "\u001c", "\u0000"],
    ["。", "、", "「", "」", "『", "』", "（", "）", "(", ")", '"', "'", "・", "…", "“", "”", "[", "]", "{", "}", "&", "<", ">"],
    ["😀", "👍", "🏽", "🇯", "🇵", "👨", "👩", "👧", "❤", "©", "®", "#", "*", "1️⃣", "#️⃣", "👨‍👩‍👧", "🏴\u{E0067}\u{E0062}\u{E007F}", "𠮷", "𩸽", "𛀁", "🈂", "㋿", "㍿", "㌀", "①", "Ⅻ", "ﬁ", "Å", "Å", "Ǆ", "ẛ̣", "한", "한", "ᄀ", "ᅡ", "ᆨ", "丽", "豈", "神", "é", "é", "Günter", "ß"],
  ];
  const anyPoint = () => {
    for (;;) {
      const c = next(next(4) === 0 ? 0x10ffff : 0xffff);
      if (c < 0xd800 || c > 0xdfff) return String.fromCodePoint(c);
    }
  };
  const out = [];
  for (let i = 0; i < count; i++) {
    let text = "";
    const way = i % 4;
    if (way === 0) {
      // The words of the rules side by side, with particles and digits between.
      for (let n = 1 + next(12); n > 0; n--) {
        text += next(3) === 0 ? pick(pick([pools[7], pools[8], pools[0]])) : pick(ruled);
      }
    } else if (way === 1) {
      for (let n = 1 + next(16); n > 0; n--) {
        const pool = pick(pools);
        for (let k = 1 + next(4); k > 0; k--) text += pick(pool);
      }
    } else if (way === 2) {
      // A real sentence, broken: characters taken out, put in, doubled or swapped.
      const points = Array.from(pick(sentences));
      for (let n = 1 + next(8); n > 0; n--) {
        const at = next(points.length + 1);
        const what = next(4);
        if (what === 0) points.splice(at, 1 + next(3));
        else if (what === 1) points.splice(at, 0, next(5) === 0 ? anyPoint() : pick(pick(pools)));
        else if (what === 2 && points.length) points.splice(at, 0, points[next(points.length)].repeat(1 + next(next(20) === 0 ? 90 : 4)));
        else points.splice(at, 0, ...points.splice(next(points.length), 1 + next(4)));
      }
      text = points.join("");
    } else {
      // Bytes as a damaged file would give them, read as UTF-8 with what cannot be read replaced.
      const bytes = Buffer.from(pick(sentences) + pick(sentences), "utf8");
      for (let n = 1 + next(12); n > 0; n--) if (bytes.length) bytes[next(bytes.length)] = next(256);
      text = bytes.subarray(next(4)).toString("utf8");
      if (next(10) === 0) for (let k = next(30); k > 0; k--) text += anyPoint();
    }
    out.push(text.toWellFormed());
  }
  out.push("", " ", "　", "a".repeat(5000), "ア".repeat(3000), "1".repeat(3000), "一".repeat(2000), "図書館的".repeat(300), sentences.slice(0, 300).join(""));
  return out;
}

if (process.argv[2] === "shard") {
  await shard(process.argv[3], process.argv[4]);
} else {
  if (!existsSync(join(root, "rust/target/release/examples/dump"))) throw new Error("build rust/examples/dump first");
  const jobs = Number(option("jobs", 8));
  const model = option("model", "m");
  const limit = Number(option("limit", 0));
  const work = option("work", mkdtempSync(join(tmpdir(), "kirimoji-equal-")));
  mkdirSync(work, { recursive: true });
  const groups = await real(limit);
  const all = Object.values(groups).flat();
  groups.made = made(all, limit ? limit * 4 : 120000, Number(option("seed", 1)));
  const started = Date.now();
  let total = 0;
  let bad = 0;
  for (const [name, texts] of Object.entries(groups)) {
    const files = Array.from({ length: jobs }, (_, j) => {
      const file = join(work, `${name}-${j}.hex`);
      // "-" stands for the empty text, which would be an empty line.
      writeFileSync(file, `${texts.filter((t, i) => t && i % jobs === j).map((t) => Buffer.from(t, "utf8").toString("hex")).join("\n")}\n`);
      return file;
    });
    const results = await Promise.all(
      files.map(
        (file) =>
          new Promise((resolve, reject) =>
            execFile(process.execPath, [import.meta.filename, "shard", file, model], { maxBuffer: 1 << 26 }, (error, out) =>
              error ? reject(error) : resolve(JSON.parse(out)),
            ),
          ),
      ),
    );
    const sum = (key) => results.reduce((a, r) => a + r[key], 0);
    total += sum("texts");
    bad += sum("different");
    console.log(`${name}\t${sum("texts")} texts\t${sum("different")} different`);
    for (const one of results.flatMap((r) => r.first).slice(0, 4)) console.log(JSON.stringify(one));
  }
  console.log(`model ${model}: ${total} texts, ${bad} different, ${Math.round((Date.now() - started) / 1000)} s`);
  process.exitCode = bad ? 1 : 0;
}
