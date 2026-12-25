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
const testSize = (name) =>
  `${number(figures.tests[name].sentences)} sentences, ${number(figures.tests[name].words)} words`;

const borders = {
  id: "borders",
  title: ["Word segmentation", "単語の区切り"],
  note: [
    `Word segmentation F1, in percent. A word is correct only when it starts and ends where the corpus's word does. Precision is the share of the package's words that are correct, recall the share of the corpus's words it finds, and F1 the harmonic mean of the two. Punctuation marks count as words. The test sets are public corpora annotated by people: GSD test (web pages; ${testSize("gsd-test")}), PUD (news and Wikipedia; ${testSize("pud")}) and KNBC (blogs; ${testSize("knbc")}). “Numbers joined” counts a number written in digits as one word for every package. GSD and PUD use UniDic's short units, which favours packages built on UniDic; KNBC uses the standard of another analyzer, JUMAN. budoux splits phrases rather than words, so this does not measure what it is for.`,
    `単語の区切りのF1（％）です。始まりと終わりの両方がコーパス（人が単語や読みの情報を付けた文章の集まり）と同じ単語だけを正解とします。適合率は、パッケージが出した単語のうち正しいものの割合です。再現率は、コーパスの単語のうち見つけられたものの割合です。F1は、この二つの調和平均です。句読点も一語と数えます。テスト用データは公開されているコーパスで、GSD（ウェブの文章。${number(figures.tests["gsd-test"].sentences)}文、${number(figures.tests["gsd-test"].words)}語）、PUD（ニュースとWikipedia。${number(figures.tests["pud"].sentences)}文、${number(figures.tests["pud"].words)}語）、KNBC（ブログ。${number(figures.tests["knbc"].sentences)}文、${number(figures.tests["knbc"].words)}語）です。「数字まとめ」は、算用数字で書いた数を、どのパッケージでも一語として数えた値です。GSDとPUDはUniDicの短い単位で区切っているので、UniDicをもとにしたパッケージに有利です。KNBCは別の解析器JUMANの基準で区切っています。budouxは単語ではなく文節に分けるので、この表ではbudouxの本来の用途は測れません。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Download", "ダウンロード"],
    ["GSD", "GSD"],
    ["GSD, numbers joined", "GSD（数字まとめ）"],
    ["PUD", "PUD"],
    ["PUD, numbers joined", "PUD（数字まとめ）"],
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
  title: ["Readings and dictionary forms", "読みと辞書形"],
  note: [
    "Readings: the share of the corpus's words containing kanji that the package both segments and reads as the corpus does. Different spellings of a long vowel count as the same; where a word has a formal and an everyday reading (私), only the corpus's one counts. Forms (dictionary forms, or lemmas): the share of the corpus's verbs, adjectives and auxiliaries that are segmented correctly and given the corpus's dictionary form. Both are recall, in percent, on the GSD, PUD and KNBC test sets described under word segmentation. KNBC's dictionary forms follow other conventions and score low for every package; they are left out of this table but are part of the averages in the summary. Packages not listed give no readings.",
    `読みは、コーパスの漢字を含む単語のうち、区切りも読みもコーパスと同じものの割合です。長音の書き方の違いは同じとみなします。改まった読みとふだんの読みがある単語（私）は、コーパスの読みだけを正解とします。辞書形（基本形、見出し語）は、コーパスの動詞、形容詞、助動詞のうち、区切りが正しく、辞書形もコーパスと同じものの割合です。どちらも再現率（％）で、テスト用データは「単語の区切り」の表と同じGSD、PUD、KNBCです。KNBCの辞書形は書き方の基準が違い、どのパッケージも低い値になります。そのため、この表には載せていませんが、まとめの表の平均には入っています。この表にないパッケージは、読みを出しません。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Readings, GSD", "読み（GSD）"],
    ["Readings, PUD", "読み（PUD）"],
    ["Readings, KNBC", "読み（KNBC）"],
    ["Forms, GSD", "辞書形（GSD）"],
    ["Forms, PUD", "辞書形（PUD）"],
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
  title: ["Names and words not in UniDic", "固有名詞と辞書にない単語"],
  note: [
    "Recall, in percent: the share of the corpus's words of each kind that the package segments correctly, on the GSD and PUD test sets. “Names” are proper nouns. “Not in UniDic” are words that UniDic 2.1.2, the source of Kirimoji's models, does not list as one entry. Many are inflected forms or phrases that a corpus counts as one word, so a package built on UniDic splits them by UniDic's rules and scores low.",
    `GSDとPUDのテスト用データで、それぞれの種類の単語を正しく区切れた割合（再現率、％）です。固有名詞は、人名や地名などです。「UniDicにない単語」は、このパッケージのモデルのもとになったUniDic 2.1.2に、一つの見出しとして載っていない単語です。多くは、コーパスが一語と数える活用した形や句です。そのため、UniDicをもとにしたパッケージはUniDicの基準で区切り、低い値になります。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Names, GSD", "固有名詞（GSD）"],
    ["Names, PUD", "固有名詞（PUD）"],
    ["Not in UniDic, GSD", "UniDicにない単語（GSD）"],
    ["Not in UniDic, PUD", "UniDicにない単語（PUD）"],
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
    "Splitting speed in characters a second, in Node on one 18-core M5 Max MacBook Pro that was also doing other work, so compare the ratios rather than the figures. Long text is the GSD test and PUD sentences as one string; short messages are 2,000 KNBC sentences of up to 40 characters. Each is the best of 9 runs. “First split” is the time to load the package and its dictionary in a new process and split one sentence, best of 5. lindera was timed as its native add-on (version 7.4.3), not the WebAssembly build whose size is given. Every call to the sudachi build tested takes about a tenth of a second, so it was timed on a smaller sample.",
    `一秒あたりに分割できる文字数です。ほかの作業もしていた、18コアのM5 Max搭載MacBook Pro一台で、Nodeを使って測りました。数字そのものより、比を見てください。長い文章は、GSDのテスト用データとPUDの文をつなげた一つの文字列です。短い文は、KNBCの40文字までの文2,000個です。どちらも9回のうちいちばん速い値です。「初回の分割」は、新しいプロセスでパッケージと辞書を読み込み、一文を分けるまでの時間で、5回のうちいちばん速い値です。linderaはネイティブのアドオン版（7.4.3）を測りました。ダウンロードの大きさは、WebAssembly版のものです。測ったsudachiは一回の呼び出しに約0.1秒かかるので、少ない文で測りました。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Long text, characters/s", "長い文章（文字/秒）"],
    ["Short messages, characters/s", "短い文（文字/秒）"],
    ["First split, ms", "初回の分割（ミリ秒）"],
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
const share = (right, of_) => (of_ ? percent((100 * right) / of_) : cell("—", null));
const sentences = {
  id: "sentences",
  title: ["Whole sentences read correctly", "文全体を正しく読めた割合"],
  note: [
    `A sentence counts only when its whole reading in hiragana matches; punctuation, symbols and spaces are ignored. The reference readings are Tatoeba's, checked by a Tatoeba member; one sentence in eight was taken. The test set (${number(whole.unseen.kuroshiro.of)} sentences) was not used to choose any reading rule, though its sentences are among the text counted to choose the words in the models. The development set (${number(whole.working.kuroshiro.of)}) was used while building the package. kuromoji is used through kuroshiro; lindera and sudachi are read by joining their words' readings, leaving a word without one as written. Kirimoji has rules for numbers written in digits and these packages as used here do not, so compare the columns without digits too. In percent.`,
    `文全体のひらがなの読みが一致したときだけ、正解とします。句読点、記号、空白は比べません。正しい読みは、Tatoebaの会員が確認したもので、8文に1文を使いました。テスト用データ（${number(whole.unseen.kuroshiro.of)}文）は、読みのきまりを選ぶのには使っていません。ただし、モデルに入れる単語を選ぶときに数えた文章には、この文も含まれます。開発用データ（${number(whole.working.kuroshiro.of)}文）は、パッケージを作るときに使いました。kuromojiはkuroshiroを通して使いました。linderaとsudachiは単語の読みをつなげ、読みのない単語は書かれたままにしました。Kirimojiには算用数字の数を読むきまりがありますが、ここで使ったほかのパッケージにはありません。数字なしの列もあわせて比べてください。単位は％です。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Test, without digits", "テスト用（数字なし）"],
    ["Test, all", "テスト用（すべて）"],
    ["Development, without digits", "開発用（数字なし）"],
    ["Development, all", "開発用（すべて）"],
  ],
  rows: ["kuroshiro", "lindera (IPADIC)", "lindera (UniDic)", "sudachi (mode C)", OURS].map((key) => {
    const test = whole.unseen[key];
    const development = whole.working[key];
    return row(key, [
      share(test.without, test.plain),
      share(test.all, test.of),
      share(development?.without, development?.plain),
      share(development?.all, development?.of),
    ]);
  }),
};

const daily = {
  id: "everyday",
  title: ["Numbers, dates, names and casual writing", "数字、日付、名前、くだけた文章"],
  note: [
    `${number(everyday.unseen[OURS].n)} marked words (dates, times, money, counters, names, places, casual speech and the like) in test sentences that were not used to develop the package. This project wrote the sentences and chose the words, so it is not an independent test. “Segmented” means the word starts and ends correctly; “segmented and read” also needs the right reading. In percent. Only these three packages were measured.`,
    `開発に使っていないテスト用の文の中で、印を付けた${number(everyday.unseen[OURS].n)}語（日付、時刻、金額、助数詞、人名、地名、くだけた話し言葉など）が対象です。文を書いたのも単語を選んだのもこのプロジェクトなので、第三者によるテストではありません。「区切りが正しい」は単語の始まりと終わりが正しいこと、「区切りも読みも正しい」はさらに読みも正しいことです。単位は％です。測ったのは、この三つのパッケージだけです。`,
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Segmented correctly", "区切りが正しい"],
    ["Segmented and read correctly", "区切りも読みも正しい"],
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
    "Speed only, in characters a second on the same MacBook, each from a text to the finished output. Long text is the GSD test sentences as one string; short messages are up to 1,000 KNBC sentences of up to 40 characters. Best of 7 runs.",
    `速さだけを比べた表です。同じMacBookで、文章から出力ができるまでに、一秒あたり何文字を処理できるかを測りました。長い文章は、GSDのテスト用データの文をつなげた一つの文字列です。短い文は、KNBCの40文字までの文（最大1,000個）です。7回のうちいちばん速い値です。`,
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

const memory = {
  id: "memory",
  title: ["Memory use", "メモリの使用量"],
  note: [
    "What each package adds to a process by loading and splitting 100,000 characters, in MB (Node 26 on Linux, arm64, in Docker; the middle of 3 runs by total); sudachi was given only 5,000. Private memory belongs to the process alone. File pages are parts of files read from disk, such as a dictionary; the system can drop them, and several processes can share them.",
    "パッケージを読み込んで10万文字を分けたときに、プロセスで増えるメモリ（MB）です。Docker上のLinux（arm64）でNode 26を使って3回測り、合計が真ん中だった回の値を載せています。sudachiは5,000文字で測りました。専有メモリは、そのプロセスだけが使うメモリです。ファイルのページは、辞書などのファイルをディスクから読み込んだ部分です。システムが必要に応じて解放でき、複数のプロセスで共有できます。",
  ],
  heads: [
    ["Package", "パッケージ"],
    ["Total", "合計"],
    ["Private", "専有メモリ"],
    ["File pages", "ファイルのページ"],
  ],
  rows: [...packages.slice(0, 4), "@sglkc/kuromoji", ...packages.slice(4)]
    .filter((key) => figures.memory[key])
    .map((key) =>
      row(
        key,
        ["total", "private", "file"].map((kind) => cell(number(figures.memory[key][kind]), figures.memory[key][kind])),
      ),
    ),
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
    head: ["Word segmentation", "単語の区切り"],
    of: (key) => average(key, "words"),
    kind: "share",
    show: oneDecimal,
    weight: 3,
  },
  { head: ["Readings", "読み"], of: (key) => average(key, "reading"), kind: "share", show: oneDecimal, weight: 3 },
  { head: ["Whole sentences", "文全体"], of: wholeOf, kind: "share", show: oneDecimal, weight: 2 },
  {
    head: ["Dictionary forms", "辞書形"],
    of: (key) => average(key, "base"),
    kind: "share",
    show: oneDecimal,
    weight: 2,
  },
  {
    head: ["Long text, characters/s", "長い文章（文字/秒）"],
    of: timeOf("longCharsPerSecond"),
    kind: "rate",
    show: number,
    weight: 1,
  },
  {
    head: ["First split, ms", "初回の分割（ミリ秒）"],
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
  {
    memory: true,
    head: ["Memory, MB", "メモリ（MB）"],
    of: (key) => figures.memory[key]?.total ?? null,
    kind: "cost",
    show: number,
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
  title: ["Summary of all packages", "全パッケージのまとめ"],
  note: [
    "★ marks the best figure in a column, and ▾ a figure of Kirimoji's that another package beats. Word segmentation (F1), readings and dictionary forms (the share of the corpus's words got right) are percentages, each the plain average over three test sets: GSD (web pages), PUD (news and Wikipedia) and KNBC (blogs). “Whole sentences” is the percentage of Tatoeba test sentences whose whole reading is correct. The tables for each measure give the definitions. “Long text” is splitting speed and “first split” the time to load and split one sentence. — means the package gives no such thing, or was not measured. Intl.Segmenter is built into the browser and Node (it was measured in Node), so it has no download. “Memory” is what a package adds to a process by loading and splitting 100,000 characters, private memory and file pages together (Node 26 on Linux, arm64, in Docker; the middle of 3 runs); sudachi was given only 5,000, as it does not finish 100,000 in reasonable time. Private memory belongs to the process alone. File pages are parts of files read from disk, such as a dictionary; the system can drop them, and several processes can share them.",
    `★は列の中でいちばん良い値です。▾は、Kirimojiの値のうち、ほかのパッケージに負けているものです。単語の区切り（F1）、読み、辞書形（コーパスの単語を正しく出せた割合）は％で、三つのテスト用データ、GSD（ウェブの文章）、PUD（ニュースとWikipedia）、KNBC（ブログ）の単純な平均です。「文全体」は、Tatoebaのテスト用の文のうち、全体の読みが正しい割合です。それぞれの定義は、項目ごとの表にあります。「長い文章」は分割の速さ、「初回の分割」はパッケージを読み込んで一文を分けるまでの時間です。—は、その機能がないか、測っていないことを示します。Intl.SegmenterはブラウザーとNodeに組み込まれているので（Nodeで測りました）、ダウンロードはありません。「メモリ」は、パッケージを読み込んで10万文字を分けたときに、プロセスで増えるメモリです。専有メモリとファイルのページを合わせた値です（Docker上のLinux（arm64）でNode 26を使い、3回測った真ん中の値）。sudachiは10万文字だと現実的な時間で終わらないので、5,000文字で測りました。専有メモリは、そのプロセスだけが使うメモリです。ファイルのページは、辞書などのファイルをディスクから読み込んだ部分です。システムが必要に応じて解放でき、複数のプロセスで共有できます。`,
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
function score(key, weights, plain, list = measures) {
  let sum = 0;
  let total = 0;
  list.forEach((measure, i) => {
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
const order = (w, plain, list) => [...ranked].sort((a, b) => score(b, w, plain, list) - score(a, w, plain, list));
// Would another choice of weights change who is first? Ten thousand random choices, the same ones every time.
function firsts(plain, list) {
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
        list,
      )[0]
    ]++;
  return Object.fromEntries(Object.entries(count).map(([key, n]) => [key, (100 * n) / draws]));
}
const chance = firsts(false);
const placePlain = order(weights, true);
// The same three, with private memory alone counted in place of all of it.
const privately = measures.map((measure) =>
  measure.memory ? { ...measure, of: (key) => figures.memory[key]?.private ?? null } : measure,
);
const own = (() => {
  const [first, second] = order(weights, false, privately);
  const share = firsts(false, privately);
  const [often] = [...ranked].sort((a, b) => share[b] - share[a]);
  return {
    first: name(first),
    score: score(first, weights, false, privately).toFixed(2),
    second: name(second),
    next: score(second, weights, false, privately).toFixed(2),
    often: name(often),
    share: share[often].toFixed(1),
    plain: name(order(weights, true, privately)[0]),
  };
})();

const ranking = {
  id: "ranking",
  title: ["Overall ranking", "総合順位"],
  note: [
    `Only the packages that give readings are ranked. For each measure in the summary, the best of them scores 1 and the others less: for accuracy, the lowest error rate (100 minus the figure) divided by the package's own; for speed, its speed divided by the highest; for first split, download and memory, the smallest divided by its own. The overall score is the weighted geometric mean, with weights: word segmentation 3, readings 3, whole sentences 2, dictionary forms 2, download 2, memory 2, long text 1, first split 1. Memory is the total, private memory and file pages together, as that is all the memory a package makes the computer use, however it loads its dictionary; it is scored by the same rule as download size, with the same weight. This project chose the weights, so two more columns test that choice: the percentage of 10,000 random sets of weights (every mix equally likely) under which the package comes first, and its place when accuracy is scored as the package's figure divided by the best figure, which gives speed and download much more influence. If only private memory is counted, ${own.first} comes first by the main score (${own.score}; ${own.second} ${own.next}), ${own.often} comes first under the most random weights (${own.share}%), and ${own.plain} is first under the second scoring.`,
    `順位を付けるのは、読みを出すパッケージだけです。まとめの表の項目ごとに、その中でいちばん良いパッケージを1点とし、ほかは1より小さくします。正確さは「いちばん低い誤り率（100から値を引いたもの）÷そのパッケージの誤り率」です。速さは「そのパッケージの速さ÷いちばん速い値」、初回の分割、ダウンロード、メモリは「いちばん小さい値÷そのパッケージの値」です。スコアは、これらの重み付き幾何平均です。重みは、単語の区切り3、読み3、文全体2、辞書形2、ダウンロード2、メモリ2、長い文章1、初回の分割1です。メモリは、専有メモリとファイルのページの合計です。辞書の読み込み方がどうであっても、パッケージのためにコンピューターが使うメモリは、この合計だからです。採点のしかたと重みは、ダウンロードと同じです。重みはこのプロジェクトが決めたので、二つの列でその選び方を確かめます。一つは、ランダムに選んだ1万通りの重み（どの配分も同じ確率）で1位になった割合です。もう一つは、正確さを「そのパッケージの値÷いちばん良い値」で採点した場合の順位です。こちらは、速さとダウンロードの影響がずっと大きくなります。専有メモリだけを数えた場合、基本の採点では${own.first}が1位です（${own.score}。${own.second}は${own.next}）。ランダムな重みでは、${own.often}が1位になる割合がいちばん高くなります（${own.share}％）。別の採点では、${own.plain}が1位です。`,
  ],
  heads: [
    ["Place", "順位"],
    ["Package", "パッケージ"],
    ["Score", "スコア"],
    ["First under random weights, %", "ランダムな重みで1位（％）"],
    ["Place, second scoring", "別の採点での順位"],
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
    add([`Word segmentation, ${shown} (%)`, `単語の区切り ${shown}（％）`], column(corpus, "words"));
    add(
      [`Word segmentation, numbers joined, ${shown} (%)`, `単語の区切り（数字まとめ）${shown}（％）`],
      column(corpus, "joined"),
    );
    add([`Readings, ${shown} (%)`, `読み ${shown}（％）`], column(corpus, "reading"));
    add([`Dictionary forms, ${shown} (%)`, `辞書形 ${shown}（％）`], column(corpus, "base"));
    add([`Names, ${shown} (%)`, `固有名詞 ${shown}（％）`], column(corpus, "names"));
    add([`Words not in UniDic, ${shown} (%)`, `UniDicにない単語 ${shown}（％）`], column(corpus, "unknown"));
  }
  const times = (measure) => Object.fromEntries(Object.entries(figures.speed).map(([key, one]) => [key, one[measure]]));
  add(
    ["Whole sentences, test set (%)", "文全体（テスト用データ、％）"],
    Object.fromEntries(compared.map((key) => [key, wholeOf(key)])),
  );
  add(["Speed, long text (characters/s)", "速さ：長い文章（文字/秒）"], times("longCharsPerSecond"));
  add(["Speed, short messages (characters/s)", "速さ：短い文（文字/秒）"], times("shortCharsPerSecond"));
  add(["First split (ms, lower is better)", "初回の分割（ミリ秒、小さいほど良い）"], times("firstResultMs"), true);
  const memoryOf = (kind) => Object.fromEntries(Object.entries(figures.memory).map(([key, one]) => [key, one[kind]]));
  add(["Memory (MB, lower is better)", "メモリ（MB、小さいほど良い）"], memoryOf("total"), true);
  add(["Private memory (MB, lower is better)", "専有メモリ（MB、小さいほど良い）"], memoryOf("private"), true);
  add(["Download (bytes, lower is better)", "ダウンロード（バイト、小さいほど良い）"], figures.sizes, true);
  return rows;
}

const ahead = {
  id: "ahead",
  title: ["Where others are better", "ほかのパッケージが上回る項目"],
  note: [
    `Every measure where another package does better than the ${mb} model, picked automatically from the results: the best such package and how many are ahead. The measures are defined under the tables below. A difference of a few tenths of a point on test sets this size is too small to show that either package is better. GSD is web pages, PUD news and Wikipedia, KNBC blogs.`,
    `${mb}のモデルよりほかのパッケージが良い項目を、数字から自動で選んで、すべて並べています。項目ごとに、いちばん良いほかのパッケージと、上回るパッケージの数を示します。項目の定義は、下の各表の説明にあります。このくらいの大きさのテスト用データでは、コンマ数ポイントの差から、どちらが良いとは言えません。GSDはウェブの文章、PUDはニュースとWikipedia、KNBCはブログです。`,
  ],
  heads: [
    ["Measure", "項目"],
    ["Best other package", "いちばん良いほかのパッケージ"],
    ["Its figure", "その値"],
    ["kirimoji (m)", "kirimoji (m)"],
    ["Packages ahead", "上回る数"],
  ],
  rows: behind(),
};

// Every table of packages opens in the order of the overall ranking, with the place beside the name; a package that is
// not ranked has none and comes after. kuroshiro is how kuromoji is used for readings, so it has kuromoji's place.
const places = new Map(order(weights, false).map((key, i) => [key, i + 1]));
places.set("kuroshiro", places.get("kuromoji"));
for (const table of [summary, borders, readings, hard, sentences, daily, speed, memory]) {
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

export const tables = [summary, ranking, ahead, borders, readings, sentences, daily, hard, speed, memory, furigana];

// The row labels that are English words.
const japanese = {
  "sudachi (mode C)": "sudachi（モードC）",
  "ruby HTML": "ルビのHTML",
  hiragana: "ひらがな",
  romaji: "ローマ字",
};
const inJapanese = (one) => (Object.hasOwn(japanese, one.words) ? cell(japanese[one.words], one.value) : one);

// The columns where a smaller figure is better.
const LOWER = { summary: [7, 8, 9], borders: [2], speed: [4], memory: [2, 3, 4] };

/** The graphs of the documentation: one column of one table each, the best first. */
export const pictures = {
  size: {
    table: "borders",
    column: 2,
    title: ["Download: smaller is better", "ダウンロード：小さいほど良い"],
  },
  borders: {
    table: "borders",
    column: 4,
    title: ["Word segmentation F1, GSD, numbers joined (%)", "単語の区切り：GSD、数字まとめ（％）"],
  },
  sentences: {
    table: "sentences",
    column: 2,
    title: ["Whole test sentences read correctly, without digits (%)", "文全体を正しく読めた割合：テスト用、数字なし（％）"],
  },
  speed: { table: "speed", column: 2, title: ["Splitting long text, characters a second", "長い文章の分割（文字/秒）"] },
};

/** A table in one language: heads, and rows of cells. */
export function inLanguage(table, language) {
  const at = language === "ja" ? 1 : 0;
  return {
    id: table.id,
    sortedBy: table.sortedBy,
    title: table.title[at],
    note: table.note[at],
    heads: table.heads.map((head) => head[at]),
    graph:
      table.heads[0][0] === "Package"
        ? table.heads.slice(2).map((_, i) => ({ column: i + 2, lower: Boolean(LOWER[table.id]?.includes(i + 2)) }))
        : undefined,
    rows: table.rows.map(({ cells, ours, ja }) => ({
      ours: Boolean(ours),
      cells: at ? (ja ? [cell(ja), ...cells.slice(1)] : cells).map(inJapanese) : cells,
    })),
  };
}
