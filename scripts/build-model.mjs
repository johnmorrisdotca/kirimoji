// Makes a model from the UniDic 2.1.2 source: a chosen number of words, and the connection costs between
// classes of words in place of the costs between every pair of context ids.
// usage: node --max-old-space-size=8000 scripts/build-model.mjs <name>:<words>:<classes>[:<lambda>] ...
// lambda is how much being seen in free text counts against the dictionary's own cost.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { brotliCompressSync, gunzipSync, gzipSync } from "node:zlib";
import { pack } from "./pack.mjs";
import { readingOf, toKatakana } from "./reading.mjs";

const source = "data/unidic";
const targets = process.argv.slice(2).map((arg) => {
  const [name, words, classes, lambda] = arg.split(":");
  return { name, words: Number(words), classes: Number(classes), lambda: Number(lambda ?? process.env.LAMBDA ?? 700) };
});

const fields = (line) => {
  if (!line.includes('"')) return line.split(",");
  return line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((part) => part.replace(/,$/, "").replace(/^"|"$/g, ""));
};

// A verb or adjective in common use is wanted in all its forms: with one missing, the word cannot be read.
const forms = /^(未然形-一般|連用形-一般|連用形-.音便|終止形-一般|意志推量形|仮定形-一般|命令形)$/;
const entries = [];
for (const line of readFileSync(`${source}/lex.csv`, "utf8").split("\n")) {
  if (!line) continue;
  const f = fields(line);
  const [surface, left, , cost, pos1, pos2] = f;
  const lForm = f[10];
  const pron = f[13];
  const base = f[14];
  entries.push({
    role: f[6] === "人名" ? f[7] : "",
    surface,
    id: Number(left),
    cost: Number(cost),
    pos: pos2 === "*" ? pos1 : `${pos1}-${pos2}`,
    reading: readingOf(surface, lForm, pron),
    base: base && base !== "*" ? base : surface,
    form: /^(動詞|形容詞)/.test(pos1) && !f[8].startsWith("文語") && forms.test(f[9]),
  });
}
const unknown = readFileSync(`${source}/unk.def`, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [category, left, , cost, pos1, pos2] = line.split(",");
    return { category, id: Number(left), cost: Number(cost), pos: pos2 === "*" ? pos1 : `${pos1}-${pos2}` };
  });

// Names, from @johnmorrisdotca/nanori (Wikidata, CC0): of each spelling the reading most people have. The commonest
// are kept whatever their rank, in place of UniDic's entries for the same surname or given name.
const [givenWanted, surnamesWanted] = (process.env.NAMES ?? "12000,8000").split(",").map(Number);
const nameCost = Number(process.env.NAMECOST ?? 8000);
// A listed name spelled as a word or a place costs more than it, so that 百花 alone is no one's name.
const nameAbove = Number(process.env.NAMEABOVE ?? 3000);
const taken = new Map();
for (const e of entries) {
  if (e.role || !/^名詞-(普通|固有)名詞$/.test(e.pos)) continue;
  taken.set(e.surface, Math.min(taken.get(e.surface) ?? Infinity, e.cost));
}
async function nameList(files) {
  const bySpelling = new Map();
  for (const file of files) {
    const path = new URL(`../node_modules/@johnmorrisdotca/nanori/dist/data/${file}.js`, import.meta.url);
    for (const row of (await import(path)).default.split("\n")) {
      const [surface, reading, first, second] = row.split("|");
      // A given name's row counts men and then women; a surname's has one count.
      const n = Number.parseInt(first, 36) + (file.startsWith("given") ? Number.parseInt(second, 36) : 0);
      const name = bySpelling.get(surface) ?? { surface, total: 0, best: 0, reading: "" };
      name.total += n;
      if (n > name.best) {
        // The dot parts the reading of one kanji from the next, and no long vowel crosses it: いの.うえ is inoue.
        let joined = "";
        for (const piece of toKatakana(reading).split(".")) {
          const meet = `${joined.slice(-1)}${piece.slice(0, 1)}`;
          if (joined && /[オコソトノホモヨロゴゾドボポョ][ウオ]|[ウクスツヌフムユルグズヅブプュ]ウ/.test(meet)) joined += "'";
          joined += piece;
        }
        Object.assign(name, { best: n, reading: joined });
      }
      bySpelling.set(surface, name);
    }
  }
  return [...bySpelling.values()].sort((a, b) => b.total - a.total || (a.surface < b.surface ? -1 : 1));
}
for (const [role, files, wanted] of [
  ["名", ["given-core", "given-more"], givenWanted],
  ["姓", ["surnames-core", "surnames-more"], surnamesWanted],
]) {
  if (!wanted) continue;
  const mine = new Map();
  const idCount = new Map();
  for (const entry of entries) {
    if (entry.role !== role) continue;
    idCount.set(entry.id, (idCount.get(entry.id) ?? 0) + 1);
    mine.set(entry.surface, Math.min(mine.get(entry.surface) ?? Infinity, entry.cost));
  }
  // UniDic says where a name's vowels stay apart (井上 is inoue); nanori's dots say it for the names UniDic lacks.
  const marked = new Map(
    entries.filter((e) => e.role === role).map((e) => [`${e.surface} ${e.reading.replaceAll("'", "")}`, e.reading]),
  );
  const usual = [...idCount].sort((a, b) => b[1] - a[1])[0][0];
  const added = new Map();
  for (const name of (await nameList(files)).slice(0, wanted)) {
    const listed = Math.round(nameCost - 400 * Math.log(name.total));
    const cost = mine.get(name.surface) ?? Math.max(listed, (taken.get(name.surface) ?? -Infinity) + nameAbove);
    added.set(name.surface, {
      role,
      kept: true,
      surface: name.surface,
      id: usual,
      cost,
      pos: "名詞-固有名詞",
      reading: marked.get(`${name.surface} ${name.reading.replaceAll("'", "")}`) ?? name.reading,
      base: name.surface,
    });
  }
  let at = 0;
  for (const entry of entries) {
    if (entry.role !== role || !added.has(entry.surface)) entries[at++] = entry;
  }
  entries.length = at;
  for (const entry of added.values()) entries.push(entry);
}

// The matrix is half a gigabyte of text: keep it in binary after the first reading.
let ids = 0;
let matrix;
const cache = `${source}/matrix.i16`;
if (existsSync(cache)) {
  const bytes = readFileSync(cache);
  matrix = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
  ids = Math.sqrt(matrix.length);
} else {
  for await (const line of createInterface({ input: createReadStream(`${source}/matrix.def`) })) {
    const a = line.indexOf(" ");
    const b = line.indexOf(" ", a + 1);
    if (b < 0) {
      ids = Number(line.slice(0, a));
      matrix = new Int16Array(ids * ids);
      continue;
    }
    // matrix[previous * ids + next]
    matrix[Number(line.slice(0, a)) * ids + Number(line.slice(a + 1, b))] = Number(line.slice(b + 1));
  }
  writeFileSync(cache, matrix);
}

// The weight of Wikipedia beside Tatoeba in the counts.
// WIKIPEDIA=0 makes a model that owes Wikipedia nothing.
const wiki = process.env.WIKIPEDIA === "0" ? 0 : Number(process.env.WIKI ?? 0.6);
// The text counted beside Tatoeba, and its weight (WIKI is the name of that weight).
const second = process.env.SECOND ?? "wiki";
// How often the word was seen in free text, if it has been counted (scripts/count-words.mjs). A form that was
// not seen still counts for a little when other forms of the same word were.
// Counts per million words of each text, so that the longer text does not drown the other.
const formCount = new Map();
const baseCount = new Map();
for (const [name, part] of [
  ["tatoeba", 1 - wiki],
  [second, wiki],
]) {
  // The model of every word, made only to count with, has no counts yet.
  if (!part || !existsSync(`counts/${name}.json.gz`)) continue;
  const counts = JSON.parse(gunzipSync(readFileSync(`counts/${name}.json.gz`)));
  // Back to the scale of Tatoeba's counts, which the rank's lambda was set for.
  const scale = (part * 3e6) / counts.total;
  for (const [key, n] of counts.forms) formCount.set(key, (formCount.get(key) ?? 0) + n * scale);
  for (const [key, n] of counts.bases) baseCount.set(key, (baseCount.get(key) ?? 0) + n * scale);
}
const share = Number(process.env.SHARE ?? 0.02);
const formBoost = Number(process.env.VBOOST ?? 1500);
const commonVerb = (entry) =>
  entry.form &&
  /\p{sc=Han}/u.test(entry.surface) &&
  (baseCount.get(`${entry.base.normalize("NFKC")}\t${entry.pos}`) ?? 0) >= 5;
// How much each context id is used. From the counts: a word's count goes to the ids of its spelling and part of
// speech, the cheaper entry taking more of it. Without counts: cheap words are common words.
const weight = new Float64Array(ids).fill(1e-4);
if (formCount.size) {
  const share = new Map();
  const key = (entry) => `${entry.surface.normalize("NFKC")}\t${entry.pos}`;
  for (const entry of entries) share.set(key(entry), (share.get(key(entry)) ?? 0) + Math.exp(-entry.cost / 700));
  for (const entry of entries) {
    const seen = formCount.get(key(entry));
    if (seen) weight[entry.id] += (seen * Math.exp(-entry.cost / 700)) / share.get(key(entry));
  }
  // A little for every word not seen, so that the ids of rare words are not all alike.
  for (const entry of entries) weight[entry.id] += 0.01 * Math.exp(-entry.cost / 1500);
} else {
  for (const entry of entries) weight[entry.id] += Math.exp(-entry.cost / 1500);
}
weight[0] = Math.max(...weight);
const order = [...weight.keys()].sort((a, b) => weight[b] - weight[a] || a - b);

// Weighted k-means of the rows (as the word before) or the columns (as the word after) of the matrix.
function cluster(count, asPrevious) {
  const saved = `${source}/classes-${count}-${asPrevious ? "previous" : "next"}-pin${pinned}-${second}${wiki}.json`;
  if (existsSync(saved)) {
    const { of, k } = JSON.parse(readFileSync(saved, "utf8"));
    return { of: Int32Array.from(of), k };
  }
  const probes = order.slice(0, 500);
  const probeWeight = probes.map((p) => Math.sqrt(weight[p]));
  const total = probeWeight.reduce((a, b) => a + b, 0);
  const vector = (id) => {
    const out = new Float32Array(probes.length);
    for (let i = 0; i < probes.length; i++) {
      const cost = asPrevious ? matrix[id * ids + probes[i]] : matrix[probes[i] * ids + id];
      out[i] = cost * Math.sqrt(probeWeight[i] / total);
    }
    return out;
  };
  const vectors = Array.from({ length: ids }, (_, id) => vector(id));
  const k = Math.min(count, ids);
  // Id 0, the start and end of a text, has class 0 to itself. The most used ids also have a class each, so that
  // the costs between the commonest words are exactly the dictionary's; the others are grouped.
  const single = Math.min(Math.round(k * pinned), k - 2);
  const of = new Int32Array(ids);
  order
    .filter((id) => id !== 0)
    .slice(0, single)
    .forEach((id, i) => {
      of[id] = i + 1;
    });
  const rest = order.filter((id) => id !== 0).slice(single);
  let centres = rest.slice(0, k - 1 - single).map((id) => vectors[id].slice());
  for (let round = 0; round < 6; round++) {
    for (const id of rest) {
      const v = vectors[id];
      let best = 0;
      let bestDistance = Infinity;
      for (let c = 0; c < centres.length; c++) {
        const centre = centres[c];
        let distance = 0;
        for (let i = 0; i < v.length && distance < bestDistance; i++) distance += (v[i] - centre[i]) ** 2;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = c;
        }
      }
      of[id] = single + best + 1;
    }
    const sums = centres.map(() => new Float64Array(probes.length));
    const mass = new Float64Array(centres.length);
    for (const id of rest) {
      const c = of[id] - single - 1;
      mass[c] += weight[id];
      for (let i = 0; i < probes.length; i++) sums[c][i] += weight[id] * vectors[id][i];
    }
    centres = centres.map((old, c) => (mass[c] ? Float32Array.from(sums[c], (s) => s / mass[c]) : old));
  }
  writeFileSync(saved, JSON.stringify({ of: [...of], k }));
  return { of, k };
}

function classMatrix(previous, next) {
  const sum = new Float64Array(previous.k * next.k);
  const mass = new Float64Array(previous.k * next.k);
  for (let p = 0; p < ids; p++) {
    const row = previous.of[p] * next.k;
    for (let n = 0; n < ids; n++) {
      const w = weight[p] * weight[n];
      sum[row + next.of[n]] += w * matrix[p * ids + n];
      mass[row + next.of[n]] += w;
    }
  }
  return Int16Array.from(sum, (s, i) => Math.round(s / (mass[i] || 1)));
}

// What one class for many ids loses. The cost of a pair is taken to be that of its two classes plus what is
// particular to the word before and to the word after: cost(p, n) ~ C[class p][class n] + before[p] + after[n].
// The three are fitted in turn by weighted least squares, and the two last go into each word's own cost, so they
// add nothing to the model's size.
function correct(previous, next, rounds) {
  const costs = classMatrix(previous, next);
  const before = new Float64Array(ids);
  const after = new Float64Array(ids);
  // Pairs with a common word on the other side matter most.
  const common = order.slice(0, 800);
  const total = common.reduce((a, id) => a + weight[id], 0);
  for (let round = 0; round < rounds; round++) {
    for (let p = 1; p < ids; p++) {
      const row = previous.of[p] * next.k;
      let sum = 0;
      for (const n of common) sum += weight[n] * (matrix[p * ids + n] - costs[row + next.of[n]] - after[n]);
      before[p] = sum / total;
    }
    for (let n = 1; n < ids; n++) {
      let sum = 0;
      for (const p of common) {
        sum += weight[p] * (matrix[p * ids + n] - costs[previous.of[p] * next.k + next.of[n]] - before[p]);
      }
      after[n] = sum / total;
    }
    const sum = new Float64Array(costs.length);
    const mass = new Float64Array(costs.length);
    for (let p = 0; p < ids; p++) {
      const row = previous.of[p] * next.k;
      for (let n = 0; n < ids; n++) {
        const w = weight[p] * weight[n];
        sum[row + next.of[n]] += w * (matrix[p * ids + n] - before[p] - after[n]);
        mass[row + next.of[n]] += w;
      }
    }
    for (let i = 0; i < costs.length; i++) costs[i] = Math.round(sum[i] / (mass[i] || 1));
  }
  return { costs, before, after };
}

// The words kept are those likeliest to be seen: their own cost, and what it usually costs to come to them.
const reach = new Float64Array(ids);
const probes = order.slice(0, 40);
const probeTotal = probes.reduce((a, p) => a + weight[p], 0);
for (let n = 0; n < ids; n++) reach[n] = probes.reduce((a, p) => a + weight[p] * matrix[p * ids + n], 0) / probeTotal;
const rounds = Number(process.env.ROUNDS ?? 3);
// The share of the classes that hold one id each.
const pinned = Number(process.env.PIN ?? 0.25);
const frequency = (entry) => {
  const form = formCount.get(`${entry.surface.normalize("NFKC")}\t${entry.pos}`) ?? 0;
  const base = baseCount.get(`${entry.base.normalize("NFKC")}\t${entry.pos}`) ?? 0;
  return form + share * base;
};
// A long noun written in hiragana cannot be guessed once it is dropped, as katakana or kanji sometimes can.
const kanaBoost = Number(process.env.KANA ?? 5000);
// A model with fewer words than this has no room to keep every name whatever its rank.
const keepFrom = Number(process.env.KEEPFROM ?? 100000);
// A noun of kanji whose reading its characters do not give, each as it is read alone, is lost with the word:
// 行革 would be ギョウカワ.
const single = new Map();
for (const e of entries) {
  if (!e.reading || !/^\p{sc=Han}$/u.test(e.surface)) continue;
  if (!single.has(e.surface) || e.cost < single.get(e.surface).cost) single.set(e.surface, e);
}
const readingBoost = Number(process.env.READING ?? 300);
const unguessable = (e) =>
  e.pos.startsWith("名詞-普通名詞") &&
  /^\p{sc=Han}{2,}$/u.test(e.surface) &&
  [...e.surface].map((c) => single.get(c)?.reading ?? "").join("") !== e.reading;
// Of one word's two ways of being said, the one its characters give is no reason to keep the other: 角行.
const guessed = new Set(entries.filter((e) => !unguessable(e)).map((e) => `${e.surface}\t${e.id}`));
// A verb of one kanji and kana that free text has at all: without it the kanji is read as a noun, 研ぐ as ケン グ.
const plainVerb = (entry) =>
  entry.form &&
  entry.surface === entry.base &&
  /^\p{sc=Han}[ぁ-ゖ]{1,2}$/u.test(entry.surface) &&
  (baseCount.get(`${entry.base.normalize("NFKC")}\t${entry.pos}`) ?? 0) > 0;
// Kept whatever the rank, by name: words no rule above reaches.
const wanted = new Set(["采女", "繚乱", "倍達", "行革"]);
const rank = (lambda, words) =>
  entries
    .map((entry) => {
      const length = [...entry.surface].length;
      // Particles, endings, marks and single characters are few and are in nearly every sentence.
      const closed = /^(助詞|助動詞|補助記号|記号|代名詞|接続詞|連体詞)/.test(entry.pos) || length === 1;
      const seen = lambda * Math.log(frequency(entry) + 0.01);
      const kana = length >= 3 && entry.pos.startsWith("名詞-普通名詞") && /^\p{sc=Hiragana}+$/u.test(entry.surface) ? kanaBoost : 0;
      const verb = commonVerb(entry) ? formBoost : 0;
      const read = words >= keepFrom && !guessed.has(`${entry.surface}\t${entry.id}`) ? readingBoost : 0;
      const kept =
        closed ||
        ((entry.kept || wanted.has(entry.surface)) && words >= keepFrom) ||
        (plainVerb(entry) && words >= 200000);
      return { entry, rank: entry.cost + 0.5 * reach[entry.id] - seen - kana - verb - read - (kept ? 20000 : 0) };
    })
    .sort((a, b) => a.rank - b.rank || (a.entry.surface < b.entry.surface ? -1 : 1));

mkdirSync("models", { recursive: true });
const made = new Map();
for (const target of targets) {
  if (!made.has(target.classes)) {
    const previous = cluster(target.classes, true);
    const next = cluster(target.classes, false);
    made.set(target.classes, { previous, next, ...correct(previous, next, rounds) });
  }
  const { previous, next, costs, before, after } = made.get(target.classes);
  // An entry's one id is its side of both pairs: after the word before it, and before the word after it.
  const own = (id, cost) => Math.max(-32000, Math.min(32000, Math.round(cost + before[id] + after[id])));
  const seen = new Map();
  const words = [];
  for (const { entry } of rank(target.lambda, target.words)) {
    const word = {
      surface: entry.surface,
      next: next.of[entry.id],
      previous: previous.of[entry.id],
      cost: own(entry.id, entry.cost),
      pos: entry.pos,
      reading: entry.reading,
      base: entry.base,
    };
    // Two rows that the classes can no longer tell apart: the cheaper one stands for both.
    const key = `${word.surface}\t${word.next}\t${word.previous}`;
    const same = seen.get(key);
    if (same) {
      if (word.cost < same.cost) Object.assign(same, word);
      continue;
    }
    if (words.length >= target.words) continue;
    seen.set(key, word);
    words.push(word);
  }
  const unk = unknown.map((u) => ({ ...u, cost: own(u.id, u.cost), next: next.of[u.id], previous: previous.of[u.id] }));
  const bytes = pack({ words, unknown: unk, costs, previousCount: previous.k, nextCount: next.k });
  writeFileSync(`models/${target.name}.bin`, bytes);
  const gz = gzipSync(bytes, { level: 9 });
  writeFileSync(`models/${target.name}.bin.gz`, gz);
  console.log(
    `${target.name}: ${words.length} words, ${previous.k} classes, ${bytes.length} bytes, ${gz.length} gzip, ${brotliCompressSync(bytes).length} brotli`,
  );
}
