// Every comparison table, made from compare/figures.json: the guides, the graphs and the demo all take them from here.
import { readFileSync } from "node:fs";

export const figures = JSON.parse(readFileSync(new URL("../compare/figures.json", import.meta.url), "utf8"));

const OURS = "kirimoji m";
// Every package is called what you install.
const names = {
  "kirimoji m": "kirimoji (m)",
  "kirimoji m1": "kirimoji (m1)",
  "kirimoji s": "kirimoji (s)",
  "kirimoji xs": "kirimoji (xs)",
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
const row = (key, cells) => ({ key, ours: key.startsWith("kirimoji"), cells: [label(key), ...cells] });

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
    "Words with both ends right, in percent (word F1). GSD (sentences from web pages), PUD (from news and Wikipedia) and KNBC (from blogs) are public texts whose words people marked by hand. “Digits joined” counts a number written in digits as one word for every package. GSD and PUD follow UniDic's idea of a word, which favours the packages built on it; KNBC follows another dictionary. budoux splits phrases, not words.",
    "両端とも正しい語の割合（単語F1、％）。GSD（ウェブの文）、PUD（ニュースとWikipediaの文）、KNBC（ブログの文）は、人が手で語を区切った公開の文章です。「数字まとめ」は、どのパッケージでも数字の並びを一語として数えた値です。GSDとPUDは語の区切り方がUniDicに従っているので、UniDicから作ったパッケージに有利です。KNBCは別の辞書の区切り方です。budouxは語ではなく文節に分けます。",
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Download", "ダウンロード"],
    ["GSD", "GSD"],
    ["GSD, digits joined", "GSD（数字まとめ）"],
    ["PUD", "PUD"],
    ["PUD, digits joined", "PUD（数字まとめ）"],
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
    "Words written with kanji that are cut and read as the corpus has them, and verbs, adjectives and auxiliaries given their dictionary form, in percent. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand. The other packages give no readings.",
    "漢字を含む語で、区切りと読みがコーパスと同じものの割合と、動詞・形容詞・助動詞の辞書の形が正しいものの割合（％）。GSDはウェブ、PUDはニュースとWikipedia、KNBCはブログの文で、どれも人が手で印を付けています。ほかのパッケージは読みを出しません。",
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
    "The share of the corpus's words found. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand. “Not in UniDic” counts the corpus's words that the dictionary our models come from does not hold as one word. Many are inflected forms or phrases that a corpus counts as one word (KNBC counts でも and このような as one), so a package built on that dictionary cuts them by its rules and scores low there.",
    "コーパスの語のうち、正しく切り出せた割合（％）。GSDはウェブ、PUDはニュースとWikipedia、KNBCはブログの文で、どれも人が手で印を付けています。「UniDicにない語」は、このパッケージのモデルのもとになった辞書に一語として載っていない語です。多くはコーパスが一語と数える活用した形や句（KNBCでは「でも」「このような」も一語）なので、その辞書から作ったものは辞書の区切り方で切り、低い値になります。",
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
    "Characters a second on an 18-core M5 Max MacBook Pro in Node, best of 9 turns, and the time to the first result in a new process. lindera was timed as its native add-on (version 7.4.3), not the WebAssembly build whose size is given. sudachi takes about a tenth of a second for any call, so it was timed on a smaller sample.",
    "18コアのM5 Max搭載MacBook ProのNodeで測った一秒あたりの文字数（9回のうち最速）と、新しいプロセスで最初の結果が出るまでの時間。linderaはネイティブ版（7.4.3）を測りました。サイズはWebAssembly版のものです。sudachiは一回の呼び出しに約0.1秒かかるので、少ない文で測りました。",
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
    ["Unseen, without digits", "未使用（数字なし）"],
    ["Unseen, all", "未使用（全部）"],
    ["Working, without digits", "開発用（数字なし）"],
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
    ["kirimoji, long text", "kirimoji（長い文章）"],
    ["kuroshiro, short messages", "kuroshiro（短い文）"],
    ["kirimoji, short messages", "kirimoji（短い文）"],
  ],
  rows: ["html", "hiragana", "latin"].map((kind) => {
    const theirs = figures.furiganaSpeed[`kuroshiro, ${kind}`];
    const ours = figures.furiganaSpeed[`${OURS}, ${kind}`];
    const each = (value) => cell(number(value), value);
    const what = { html: "ruby HTML", hiragana: "hiragana", latin: "romaji" }[kind];
    return { cells: [cell(what), each(theirs.long), each(ours.long), each(theirs.short), each(ours.short)] };
  }),
};

// The summary: one row for each package, one column for each thing a chooser asks about. An accuracy figure is the
// average over the three test texts, so no text is picked for being kind to anybody.
const compared = [
  "sudachi (mode C)",
  "lindera (UniDic)",
  "kuromoji",
  "lindera (IPADIC)",
  OURS,
  "budoux",
  "tiny-segmenter",
  "Intl.Segmenter",
];
const average = (key, measure) => {
  const values = ["gsd-test", "pud", "knbc"].map((corpus) => of(key, corpus, measure));
  return values.every((value) => value > 0) ? values.reduce((a, b) => a + b, 0) / values.length : null;
};
// kuromoji reads whole sentences through kuroshiro, which is how people use it for that.
const wholeOf = (key) => {
  const one = figures.whole.unseen[key === "kuromoji" ? "kuroshiro" : key];
  return one ? (100 * one.all) / one.of : null;
};
const timeOf = (measure) => (key) => figures.speed[key]?.[measure] ?? null;
const oneDecimal = (value) => value.toFixed(1);
// `kind` says how two figures compare: a share by what is left wrong, a rate by how much more, a cost by how much less.
const measures = [
  {
    head: ["Word borders", "語の区切り"],
    of: (key) => average(key, "words"),
    kind: "share",
    show: oneDecimal,
    weight: 3,
  },
  { head: ["Readings", "読み"], of: (key) => average(key, "reading"), kind: "share", show: oneDecimal, weight: 3 },
  { head: ["Whole sentences", "文全体"], of: wholeOf, kind: "share", show: oneDecimal, weight: 2 },
  {
    head: ["Dictionary forms", "辞書の形"],
    of: (key) => average(key, "base"),
    kind: "share",
    show: oneDecimal,
    weight: 2,
  },
  {
    head: ["Long text, characters/s", "長い文章（字/秒）"],
    of: timeOf("longCharsPerSecond"),
    kind: "rate",
    show: number,
    weight: 1,
  },
  {
    head: ["First result, ms", "最初の結果（ミリ秒）"],
    of: timeOf("firstResultMs"),
    kind: "cost",
    show: number,
    weight: 1,
  },
  {
    head: ["Download", "ダウンロード"],
    of: (key) => figures.sizes[key] ?? 0,
    kind: "cost",
    show: (v) => (v ? size(v) : "0"),
    weight: 2,
  },
];
const best = measures.map((measure) => {
  const values = compared.map(measure.of).filter((value) => value !== null && !(measure.kind === "cost" && !value));
  return measure.kind === "cost" ? Math.min(...values) : Math.max(...values);
});
// The browser's own segmenter is no download at all, which no package can be measured against: it is shown, and left
// out of "best".
const better = (measure, a, b) => (measure.kind === "cost" ? a < b : a > b);

const summary = {
  id: "summary",
  title: ["Every package at a glance", "全パッケージのまとめ"],
  note: [
    "★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Accuracy is in percent, averaged over three public texts marked by hand: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). Whole sentences are Tatoeba's unseen ones; kuromoji reads them through kuroshiro, and lindera and sudachi by joining the readings of their words. — means the package gives no such thing, or was not measured. Intl.Segmenter is part of the browser, so it downloads nothing.",
    "★は列の中でいちばん良い値、▾はKirimojiより良いパッケージがある値です。正確さは、人が手で印を付けた三つの公開の文章GSD（ウェブ）、PUD（ニュースとWikipedia）、KNBC（ブログ）の平均（％）です。文全体はTatoebaの未使用の文で、kuromojiはkuroshiroを通し、linderaとsudachiは語の読みをつなげて読みます。—はその機能がないか、測っていないことを示します。Intl.Segmenterはブラウザの一部なので、ダウンロードはありません。",
  ],
  heads: [["Package", "パッケージ"], ...measures.map((measure) => measure.head)],
  rows: compared.map((key) =>
    row(
      key,
      measures.map((measure, i) => {
        const value = measure.of(key);
        if (value === null) return cell("—", null);
        const free = measure.kind === "cost" && !value;
        const sign = free ? "" : value === best[i] ? " ★" : key === OURS && better(measure, best[i], value) ? " ▾" : "";
        return cell(`${measure.show(value)}${sign}`, value);
      }),
    ),
  ),
};

// The overall ranking: only packages that give readings, since that is what this one is for.
const ranked = compared.filter((key) => wholeOf(key) !== null && average(key, "reading") !== null);
function score(key, weights, plain) {
  let sum = 0;
  let total = 0;
  measures.forEach((measure, i) => {
    const value = measure.of(key);
    const values = ranked.map(measure.of);
    const top = measure.kind === "cost" ? Math.min(...values) : Math.max(...values);
    let ratio = measure.kind === "cost" ? top / value : value / top;
    if (measure.kind === "share" && !plain) ratio = (100 - top) / (100 - value);
    sum += weights[i] * Math.log(ratio);
    total += weights[i];
  });
  return Math.exp(sum / total);
}
const weights = measures.map((measure) => measure.weight);
const order = (w, plain) => [...ranked].sort((a, b) => score(b, w, plain) - score(a, w, plain));
// Would another choice of weights change who is first? Ten thousand random choices, the same ones every time.
function firsts(plain) {
  let seed = 1;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const count = Object.fromEntries(ranked.map((key) => [key, 0]));
  const draws = 10000;
  for (let i = 0; i < draws; i++)
    count[
      order(
        measures.map(() => -Math.log(random())),
        plain,
      )[0]
    ]++;
  return Object.fromEntries(Object.entries(count).map(([key, n]) => [key, (100 * n) / draws]));
}
const chance = firsts(false);
const placePlain = order(weights, true);

const ranking = {
  id: "ranking",
  title: ["Overall ranking", "総合順位"],
  note: [
    "Only the packages that give readings are ranked. In each column of the summary, a package gets 1 for the best figure and less the further it is behind: for accuracy, the best one's share of mistakes divided by its own; for speed, its speed divided by the best; for first result and download, the best divided by its own. The score is the geometric mean of those, with weights: word borders 3, readings 3, whole sentences 2, dictionary forms 2, download 2, long text 1, first result 1. The weights are a judgement, so two more columns show how much depends on it: how often each package comes first when the weights are drawn at random (10,000 draws), and its place if accuracy is scored as figure divided by best figure, which lets download and speed count for far more.",
    "順位を付けるのは、読みを出すパッケージだけです。まとめの表の各列で、いちばん良い値を1とし、差が大きいほど小さくします。正確さは「最良の誤りの割合÷自分の誤りの割合」、速さは「自分の速さ÷最速」、最初の結果とダウンロードは「最良÷自分」です。得点はその加重幾何平均で、重みは語の区切り3、読み3、文全体2、辞書の形2、ダウンロード2、長い文章1、最初の結果1です。重みは判断で決めたものなので、どれだけ左右されるかを二つの列で示します。重みを無作為に選んだ1万回で一位になった割合と、正確さを「値÷最良の値」で点にした場合の順位（ダウンロードと速さの影響がずっと大きくなります）です。",
  ],
  heads: [
    ["Place", "順位"],
    ["Package", "パッケージ"],
    ["Score", "得点"],
    ["First with random weights, %", "無作為の重みで一位（％）"],
    ["Place, simple ratios", "単純な比の順位"],
  ],
  sortedBy: 0,
  rows: order(weights, false).map((key, i) => ({
    ours: key === OURS,
    cells: [
      cell(String(i + 1), i + 1),
      label(key),
      cell(score(key, weights, false).toFixed(2), score(key, weights, false)),
      cell(chance[key].toFixed(1), chance[key]),
      cell(String(placePlain.indexOf(key) + 1), placePlain.indexOf(key) + 1),
    ],
  })),
};

const mb = `${(figures.sizes["kirimoji m"] / 1e6).toFixed(1)} MB`;

// Every measure where another package does better than the ${mb} model, one row each: found from the figures, not
// chosen.
function behind() {
  const rows = [];
  const add = (test, list, lower = false) => {
    const ours = list[OURS];
    const ahead = Object.entries(list)
      .filter(([key, value]) => !key.startsWith("kirimoji") && value && (lower ? value < ours : value > ours))
      .sort((a, b) => (lower ? a[1] - b[1] : b[1] - a[1]));
    if (!ahead.length) return;
    const [[key, value]] = ahead;
    const shown = (one) => (test[0].includes("(%)") ? one.toFixed(1) : number(one));
    rows.push({
      cells: [
        cell(test[0]),
        label(key),
        cell(shown(value), value),
        cell(shown(ours), ours),
        cell(String(ahead.length), ahead.length),
      ],
      ja: test[1],
    });
  };
  const column = (corpus, measure) => Object.fromEntries(packages.map((key) => [key, of(key, corpus, measure)]));
  const corpora = [
    ["gsd-test", "GSD"],
    ["pud", "PUD"],
    ["knbc", "KNBC"],
  ];
  for (const [corpus, shown] of corpora) {
    add([`Word borders, ${shown} (%)`, `語の区切り ${shown}（％）`], column(corpus, "words"));
    add(
      [`Word borders, digits joined, ${shown} (%)`, `語の区切り（数字まとめ）${shown}（％）`],
      column(corpus, "joined"),
    );
    add([`Readings, ${shown} (%)`, `読み ${shown}（％）`], column(corpus, "reading"));
    add([`Dictionary forms, ${shown} (%)`, `辞書の形 ${shown}（％）`], column(corpus, "base"));
    add([`Names, ${shown} (%)`, `固有名詞 ${shown}（％）`], column(corpus, "names"));
    add([`Words not in UniDic, ${shown} (%)`, `UniDicにない語 ${shown}（％）`], column(corpus, "unknown"));
  }
  const times = (measure) => Object.fromEntries(Object.entries(figures.speed).map(([key, one]) => [key, one[measure]]));
  add(
    ["Whole sentences, unseen (%)", "文全体（未使用の文、％）"],
    Object.fromEntries(compared.map((key) => [key, wholeOf(key)])),
  );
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
    `One row for every measure on these pages where another package does better than the ${mb} model, found from the figures: the best such package, and how many are ahead. GSD is sentences from web pages, PUD from news and Wikipedia, KNBC from blogs, all marked by hand.`,
    `このページの測定のうち、ほかのパッケージが${mb}のモデルより良い項目を、一項目一行で並べています。いちばん良いパッケージと、上にあるパッケージの数です。数字から自動で選んでいます。GSDはウェブ、PUDはニュースとWikipedia、KNBCはブログの文で、人が手で印を付けています。`,
  ],
  heads: [
    ["Measure", "項目"],
    ["Best other package", "いちばん良いパッケージ"],
    ["Its figure", "その値"],
    ["kirimoji (m)", "kirimoji（m）"],
    ["Packages ahead", "上の数"],
  ],
  rows: behind(),
};

// Every table of packages opens in the order of the overall ranking, with the place beside the name; a package that is
// not ranked has none and comes after. kuroshiro is how kuromoji is used for readings, so it has kuromoji's place.
const places = new Map(order(weights, false).map((key, i) => [key, i + 1]));
places.set("kuroshiro", places.get("kuromoji"));
for (const table of [summary, borders, readings, hard, sentences, daily, speed]) {
  const place = (one) => places.get(one.key) ?? Number.POSITIVE_INFINITY;
  table.heads.splice(1, 0, ["Rank", "順位"]);
  table.rows = [...table.rows].sort((a, b) => place(a) - place(b) || 0);
  for (const one of table.rows) {
    const at = places.get(one.key);
    one.cells.splice(1, 0, at ? cell(String(at), at) : cell("—", null));
  }
  table.sortedBy = 1;
}

// The figures the guides give in running text, filled in between <!--f:key--> and <!--/f-->.
const { words: held, costs } = figures.models;
const unit = (key) => `${((100 * figures.units[key].same) / figures.units[key].all).toFixed(1)}%`;
export const facts = {
  "download.m.short": `${(figures.sizes["kirimoji m"] / 1e6).toFixed(1)} MB`,
  ...Object.fromEntries(["s", "m1", "m"].map((n) => [`download.${n}`, size(figures.sizes[`kirimoji ${n}`])])),
  ...Object.fromEntries(Object.entries(held).map(([n, count]) => [`words.${n}`, number(count)])),
  "units.news.short": unit("news short"),
  "units.news.long": unit("news long"),
  "units.everyday.short": unit("everyday short"),
  "units.everyday.long": unit("everyday long"),
  ...Object.fromEntries(Object.entries(costs).map(([surface, cost]) => [`cost.${surface}`, number(cost)])),
  "cost.東京+都": number(costs.東京 + costs.都),
  "cost.東+京都": number(costs.東 + costs.京都),
};

export const tables = [summary, ranking, ahead, borders, readings, sentences, daily, hard, speed, furigana];

/** A table in one language: heads, and rows of cells. */
export function inLanguage(table, language) {
  const at = language === "ja" ? 1 : 0;
  return {
    id: table.id,
    sortedBy: table.sortedBy,
    title: table.title[at],
    note: table.note[at],
    heads: table.heads.map((head) => head[at]),
    rows: table.rows.map(({ cells, ours, ja }) => ({
      ours: Boolean(ours),
      cells: at && ja ? [cell(ja), ...cells.slice(1)] : cells,
    })),
  };
}
