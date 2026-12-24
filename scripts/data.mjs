// Every comparison table, made from compare/figures.json: the guides, the graphs and the demo all take them from here.
import { readFileSync } from "node:fs";

export const figures = JSON.parse(readFileSync(new URL("../compare/figures.json", import.meta.url), "utf8"));

const OURS = "kirimoji m";
const names = {
  "kirimoji m": "Kirimoji (m)",
  "kirimoji m1": "Kirimoji (m1)",
  "kirimoji s": "Kirimoji (s)",
  "kirimoji xs": "Kirimoji (xs)",
  "lindera (IPADIC)": "lindera (IPADIC)",
  "lindera (UniDic)": "lindera (UniDic)",
  "sudachi (mode C)": "sudachi (mode C)",
};
const name = (key) => names[key] ?? key;
const size = (bytes) => (bytes < 1e6 ? `${Math.round(bytes / 1000)} kB` : `${(bytes / 1e6).toFixed(2)} MB`);
const number = (value) => Math.round(value).toLocaleString("en-US");

/** A cell: what is shown, and what it sorts by (null sorts last). */
const cell = (words, value = words) => ({ words, value });
const percent = (value) => (value ? cell(value.toFixed(1), value) : cell("—", null));
const label = (key) => cell(name(key));
const download = (key) => (figures.sizes[key] ? cell(size(figures.sizes[key]), figures.sizes[key]) : cell("0", 0));
const row = (key, cells) => ({ ours: key.startsWith("kirimoji"), cells: [label(key), ...cells] });

// The order of most tables: by download, the largest first.
const packages = [
  "sudachi (mode C)",
  "lindera (UniDic)",
  "kuromoji",
  "lindera (IPADIC)",
  "kirimoji m",
  "kirimoji m1",
  "kirimoji s",
  "kirimoji xs",
  "budoux",
  "tiny-segmenter",
  "Intl.Segmenter",
];
const { quality } = figures;
const of = (key, corpus, measure) => quality[key]?.[corpus]?.[measure];
const readers = packages.filter((key) => of(key, "gsd-test", "reading") > 0);

const borders = {
  id: "borders",
  title: ["Where words begin and end", "語の区切り"],
  note: [
    "Words with both ends right, in percent (word F1). “Figures joined” counts a number written in digits as one word for every package. GSD and PUD follow UniDic's idea of a word, which favours the packages built on it; KNBC (blogs) follows another dictionary. budoux splits phrases, not words.",
    "両端とも正しい語の割合（単語F1、％）。「数字まとめ」は、どのパッケージでも数字の並びを一語として数えた値です。GSDとPUDは語の区切り方がUniDicに従っているので、UniDicから作ったパッケージに有利です。KNBC（ブログ）は別の辞書の区切り方です。budouxは語ではなく文節に分けます。",
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Download", "ダウンロード"],
    ["GSD", "GSD"],
    ["GSD, figures joined", "GSD（数字まとめ）"],
    ["PUD", "PUD"],
    ["PUD, figures joined", "PUD（数字まとめ）"],
    ["KNBC blogs", "KNBCブログ"],
  ],
  rows: packages.map((key) =>
    row(key, [
      download(key),
      percent(of(key, "gsd-test", "words")),
      percent(of(key, "gsd-test", "joined")),
      percent(of(key, "pud", "words")),
      percent(of(key, "pud", "joined")),
      percent(of(key, "knbc", "words")),
    ]),
  ),
};

const readings = {
  id: "readings",
  title: ["Readings and dictionary forms", "読みと辞書の形"],
  note: [
    "Words written with kanji that are cut and read as the corpus has them, and verbs, adjectives and auxiliaries given their dictionary form, in percent. The other packages give no readings.",
    "漢字を含む語で、区切りと読みがコーパスと同じものの割合と、動詞・形容詞・助動詞の辞書の形が正しいものの割合（％）。ほかのパッケージは読みを出しません。",
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Readings, GSD", "読み（GSD）"],
    ["Readings, PUD", "読み（PUD）"],
    ["Readings, KNBC", "読み（KNBC）"],
    ["Forms, GSD", "辞書の形（GSD）"],
    ["Forms, PUD", "辞書の形（PUD）"],
  ],
  rows: readers.map((key) =>
    row(key, [
      percent(of(key, "gsd-test", "reading")),
      percent(of(key, "pud", "reading")),
      percent(of(key, "knbc", "reading")),
      percent(of(key, "gsd-test", "base")),
      percent(of(key, "pud", "base")),
    ]),
  ),
};

const hard = {
  id: "hard",
  title: ["Names, and words a dictionary lacks", "固有名詞と辞書にない語"],
  note: [
    "The share of the corpus's words found. “Not in UniDic” is measured against the dictionary our models are cut from, so it is hard on everything built from it.",
    "コーパスの語のうち、正しく切り出せた割合（％）。「UniDicにない語」は、このパッケージのモデルのもとになった辞書を基準にしているので、その辞書から作ったものには厳しい測り方です。",
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Names, GSD", "固有名詞（GSD）"],
    ["Names, PUD", "固有名詞（PUD）"],
    ["Not in UniDic, GSD", "UniDicにない語（GSD）"],
    ["Not in UniDic, PUD", "UniDicにない語（PUD）"],
  ],
  rows: packages
    .filter((key) => key !== "budoux" && key !== "kirimoji xs")
    .map((key) =>
      row(key, [
        percent(of(key, "gsd-test", "names")),
        percent(of(key, "pud", "names")),
        percent(of(key, "gsd-test", "unknown")),
        percent(of(key, "pud", "unknown")),
      ]),
    ),
};

const speed = {
  id: "speed",
  title: ["Speed of splitting", "分割の速さ"],
  note: [
    "Characters a second on an 18-core M5 Max MacBook Pro in Node, best of 9 turns, and the time to the first result in a new process. lindera was timed as its native add-on (version 7.4.2), not the WebAssembly build whose size is given. sudachi takes about a tenth of a second for any call and is not listed.",
    "18コアのM5 Max搭載MacBook ProのNodeで測った一秒あたりの文字数（9回のうち最速）と、新しいプロセスで最初の結果が出るまでの時間。linderaはネイティブ版（7.4.2）を測りました。サイズはWebAssembly版のものです。sudachiは一回の呼び出しに約0.1秒かかるので、表にありません。",
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Long text, characters/s", "長い文章（字/秒）"],
    ["Short messages, characters/s", "短い文（字/秒）"],
    ["First result, ms", "最初の結果（ミリ秒）"],
  ],
  rows: Object.entries(figures.speed).map(([key, one]) =>
    row(key, [
      cell(number(one.longCharsPerSecond), one.longCharsPerSecond),
      cell(number(one.shortCharsPerSecond), one.shortCharsPerSecond),
      cell(number(one.firstResultMs), one.firstResultMs),
    ]),
  ),
};

const { whole, everyday } = figures;
const share = (right, of_) => percent((100 * right) / of_);
const sentences = {
  id: "sentences",
  title: ["Whole sentences read right", "文全体を正しく読めた割合"],
  note: [
    `A sentence counts only when its whole reading in hiragana is right. Tatoeba's sentences with readings checked by a member: ${number(whole.unseen.kuroshiro.of)} not looked at while working, ${number(whole.working.kuroshiro.of)} used while working. In percent.`,
    `文全体のひらがなの読みがすべて正しいときだけ正解とします。Tatoebaの会員が確認した読みがある文で、開発中に見なかった${number(whole.unseen.kuroshiro.of)}文と、開発に使った${number(whole.working.kuroshiro.of)}文です（％）。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Unseen, without figures", "未使用（数字なし）"],
    ["Unseen, all", "未使用（全部）"],
    ["Working, without figures", "開発用（数字なし）"],
    ["Working, all", "開発用（全部）"],
  ],
  rows: ["kuroshiro", OURS].map((key) =>
    row(key, [
      share(whole.unseen[key].without, whole.unseen[key].plain),
      share(whole.unseen[key].all, whole.unseen[key].of),
      share(whole.working[key].without, whole.working[key].plain),
      share(whole.working[key].all, whole.working[key].of),
    ]),
  ),
};

const daily = {
  id: "everyday",
  title: ["Everyday text", "日常の文章"],
  note: [
    `Dates, times, money, counters, names, places and the like, ${number(everyday.unseen[OURS].n)} marked words in sentences written for this project and not looked at while working. In percent.`,
    `日付、時刻、金額、助数詞、人名、地名などの語です。このプロジェクト用に書き、開発中に見なかった文の中の${number(everyday.unseen[OURS].n)}語が対象です（％）。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Cut right", "区切りが正しい"],
    ["Cut and read right", "区切りも読みも正しい"],
  ],
  rows: ["kuromoji", "lindera (IPADIC)", OURS].map((key) =>
    row(key, [
      share(everyday.unseen[key].cut, everyday.unseen[key].n),
      share(everyday.unseen[key].read, everyday.unseen[key].n),
    ]),
  ),
};

const furigana = {
  id: "furigana",
  title: ["Speed of furigana and readings", "ふりがなと読みの速さ"],
  note: [
    "Characters a second on the same MacBook, each from a text to the finished output.",
    "同じMacBookで、文章から出力ができるまでの一秒あたりの文字数です。",
  ],
  heads: [
    ["Output", "出力"],
    ["kuroshiro, long text", "kuroshiro（長い文章）"],
    ["Kirimoji, long text", "Kirimoji（長い文章）"],
    ["kuroshiro, short messages", "kuroshiro（短い文）"],
    ["Kirimoji, short messages", "Kirimoji（短い文）"],
  ],
  rows: ["html", "hiragana", "latin"].map((kind) => {
    const theirs = figures.furiganaSpeed[`kuroshiro, ${kind}`];
    const ours = figures.furiganaSpeed[`${OURS}, ${kind}`];
    const each = (value) => cell(number(value), value);
    const what = { html: "ruby HTML", hiragana: "hiragana", latin: "romaji" }[kind];
    return { cells: [cell(what), each(theirs.long), each(ours.long), each(theirs.short), each(ours.short)] };
  }),
};

// Every measure where another package does better than the 1.5 MB model: found from the figures, not chosen.
function behind() {
  const rows = [];
  const add = (test, list, lower = false) => {
    const ours = list[OURS];
    for (const [key, value] of Object.entries(list)) {
      if (key.startsWith("kirimoji") || !value) continue;
      if (lower ? value >= ours : value <= ours) continue;
      const shown = (one) => (test[0].includes("(%)") ? one.toFixed(1) : number(one));
      rows.push({ cells: [cell(test[0]), label(key), cell(shown(value), value), cell(shown(ours), ours)], ja: test[1] });
    }
  };
  const column = (corpus, measure) => Object.fromEntries(packages.map((key) => [key, of(key, corpus, measure)]));
  const corpora = [
    ["gsd-test", "GSD"],
    ["pud", "PUD"],
    ["knbc", "KNBC"],
  ];
  for (const [corpus, shown] of corpora) {
    add([`Word borders, ${shown} (%)`, `語の区切り ${shown}（％）`], column(corpus, "words"));
    add([`Word borders, figures joined, ${shown} (%)`, `語の区切り（数字まとめ）${shown}（％）`], column(corpus, "joined"));
    add([`Readings, ${shown} (%)`, `読み ${shown}（％）`], column(corpus, "reading"));
    add([`Dictionary forms, ${shown} (%)`, `辞書の形 ${shown}（％）`], column(corpus, "base"));
    add([`Names, ${shown} (%)`, `固有名詞 ${shown}（％）`], column(corpus, "names"));
    add([`Words not in UniDic, ${shown} (%)`, `UniDicにない語 ${shown}（％）`], column(corpus, "unknown"));
  }
  const times = (measure) => Object.fromEntries(Object.entries(figures.speed).map(([key, one]) => [key, one[measure]]));
  add(["Speed, long text (characters/s)", "速さ・長い文章（字/秒）"], times("longCharsPerSecond"));
  add(["Speed, short messages (characters/s)", "速さ・短い文（字/秒）"], times("shortCharsPerSecond"));
  add(["First result (ms, lower is better)", "最初の結果（ミリ秒、小さいほうが良い）"], times("firstResultMs"), true);
  add(["Download (bytes, lower is better)", "ダウンロード（バイト、小さいほうが良い）"], figures.sizes, true);
  return rows;
}

const ahead = {
  id: "ahead",
  title: ["Where others are better", "ほかのパッケージが上の項目"],
  note: [
    "Every measure on these pages where another package does better than the 1.5 MB model, found from the figures.",
    "このページの測定のうち、ほかのパッケージが1.5 MBのモデルより良い結果になったものすべてです。数字から自動で選んでいます。",
  ],
  heads: [
    ["Measure", "項目"],
    ["Package", "パッケージ"],
    ["Its figure", "その値"],
    ["Kirimoji (m)", "Kirimoji（m）"],
  ],
  rows: behind(),
};

export const tables = [borders, readings, sentences, daily, hard, speed, furigana, ahead];

/** A table in one language: heads, and rows of cells. */
export function inLanguage(table, language) {
  const at = language === "ja" ? 1 : 0;
  return {
    id: table.id,
    title: table.title[at],
    note: table.note[at],
    heads: table.heads.map((head) => head[at]),
    rows: table.rows.map(({ cells, ours, ja }) => ({
      ours: Boolean(ours),
      cells: at && ja ? [cell(ja), ...cells.slice(1)] : cells,
    })),
  };
}
