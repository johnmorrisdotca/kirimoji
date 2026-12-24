import "@johnmorrisdotca/kazoku-ui/language-picker/define";
import "@johnmorrisdotca/kazoku-ui/menu/define";
import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import "@johnmorrisdotca/kazoku-ui/theme-switch/define";
import { furigana, type Model, openModel, read, rubyHtml, split, type Word } from "../src/index.js";
import { EXAMPLE_NAMES, EXAMPLES, WORDS } from "./words.js";

type Key = keyof typeof WORDS.en;
interface Cell {
  words: string;
  value: string | number | null;
}
interface Table {
  id: string;
  title: string;
  note: string;
  heads: string[];
  rows: { ours: boolean; cells: Cell[] }[];
}

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const language = (): "en" | "ja" => (document.documentElement.lang.startsWith("ja") ? "ja" : "en");
const say = (key: Key) => WORDS[language()][key];
const element = <K extends keyof HTMLElementTagNameMap>(name: K, ...children: (Node | string)[]) => {
  const node = document.createElement(name);
  node.append(...children);
  return node;
};
const pressed = (group: HTMLElement, chosen: Element) => {
  for (const button of group.querySelectorAll("button"))
    button.setAttribute("aria-pressed", String(button === chosen));
};

let model: Model | undefined;
let view = "words";
let units: "short" | "long" = "short";
let tables: Record<"en" | "ja", Table[]> | undefined;
let chosenTable = "ahead";
const text = $("text") as HTMLTextAreaElement;

// ---- A sortable table ----

function sortable(heads: string[], rows: { ours?: boolean; cells: Cell[] }[]): HTMLTableElement {
  const body = element("tbody");
  const lines = rows.map(({ ours, cells }) => {
    const line = element(
      "tr",
      ...cells.map((cell, i) => {
        const node = element(i === 0 ? "th" : "td", cell.words);
        if (i === 0) node.setAttribute("scope", "row");
        else if (typeof cell.value !== "string") node.className = "number";
        return node;
      }),
    );
    line.toggleAttribute("data-ours", Boolean(ours));
    return { line, cells };
  });
  const columns: HTMLTableCellElement[] = heads.map((words, at) => {
    const button = element("button", words);
    button.type = "button";
    const head = element("th", button);
    head.scope = "col";
    button.addEventListener("click", () => {
      const up = head.getAttribute("aria-sort") !== "ascending";
      for (const one of columns) one.removeAttribute("aria-sort");
      head.setAttribute("aria-sort", up ? "ascending" : "descending");
      lines.sort((a, b) => {
        const one = (a.cells[at] as Cell).value;
        const other = (b.cells[at] as Cell).value;
        // What has no value stays last either way.
        if (one === null || other === null) return Number(one === null) - Number(other === null);
        const order =
          typeof one === "number" && typeof other === "number" ? one - other : String(one).localeCompare(String(other));
        return up ? order : -order;
      });
      body.append(...lines.map(({ line }) => line));
    });
    return head;
  });
  body.append(...lines.map(({ line }) => line));
  return element("table", element("thead", element("tr", ...columns)), body);
}

// ---- Try it ----

const plain = (value: string): Cell => ({ words: value, value });

function drawResult(): void {
  const result = $("result");
  if (!model) return;
  const input = text.value;
  const start = performance.now();
  const words = split(model, input, { units });
  const ms = Math.max(1, Math.round(performance.now() - start));
  $("status").textContent = say("split").replace("{words}", String(words.length)).replace("{ms}", String(ms));
  if (view === "words") {
    const rows = words.map((word) => ({
      cells: [
        plain(word.surface),
        plain(word.reading),
        plain(word.reading ? read(word.surface, [{ ...word, start: 0, end: word.surface.length }], "latin") : ""),
        plain(word.base),
        plain(word.pos),
      ],
    }));
    result.replaceChildren(sortable([say("word"), say("reading"), say("latin"), say("base"), say("part")], rows));
  } else if (view === "furigana") {
    const box = element("div");
    box.className = "furigana";
    box.lang = "ja";
    // rubyHtml escapes what was typed.
    box.innerHTML = rubyHtml(furigana(input, words));
    result.replaceChildren(box);
  } else {
    const list = element("dl");
    list.className = "readings";
    for (const script of ["hiragana", "katakana", "latin"] as const)
      list.append(element("dt", say(script)), element("dd", read(input, words, script)));
    result.replaceChildren(list);
  }
}

// ---- How it splits ----

/** The dictionary's words that start at one character: the cheapest of each way of writing and reading. */
function startingAt(dictionary: Model, input: string, position: number) {
  const { trie } = dictionary;
  const found = new Map<string, { surface: string; reading: string; cost: number }>();
  let node = trie.start[input.charCodeAt(position)] as number;
  for (let end = position + 1; node; end++) {
    const surface = input.slice(position, end);
    const first = trie.firstWord[node] as number;
    for (let word = first; word < first + (trie.wordCount[node] as number); word++) {
      const reading = dictionary.reading(word, surface).replaceAll("'", "");
      const cost = dictionary.cost[word] as number;
      const key = `${surface} ${reading}`;
      if (cost < (found.get(key)?.cost ?? Number.POSITIVE_INFINITY)) found.set(key, { surface, reading, cost });
    }
    if (end >= input.length) break;
    let next = 0;
    const child = trie.firstChild[node] as number;
    for (let at = child; at < child + (trie.childCount[node] as number); at++)
      if (trie.code[at] === input.charCodeAt(end)) next = at;
    node = next;
  }
  return [...found.values()].sort((one, other) => one.cost - other.cost);
}

function drawLattice(): void {
  if (!model) return;
  const sentence = (text.value.split(/(?<=[。！？\n])/u)[0] ?? "").trim().slice(0, 24);
  const chosen = new Map(split(model, sentence).map((word: Word) => [word.start, word]));
  const columns = element("div");
  columns.className = "columns";
  columns.lang = "ja";
  for (let position = 0; position < sentence.length; position++) {
    const column = element("div", element("b", sentence[position] as string));
    column.className = "column";
    const all = startingAt(model, sentence, position);
    const word = chosen.get(position);
    const same = all.filter((one) => one.surface === word?.surface);
    const taken = same.find((one) => one.reading === word?.reading) ?? same[0];
    const shown = all.slice(0, 5);
    if (taken && !shown.includes(taken)) shown.push(taken);
    for (const one of shown) {
      const box = element("span", element("strong", one.surface), `${one.reading} ${one.cost.toLocaleString("en-US")}`);
      box.className = "candidate";
      box.toggleAttribute("data-chosen", one === taken);
      column.append(box);
    }
    columns.append(column);
  }
  $("lattice").replaceChildren(columns);
}

// ---- Compare ----

function drawTable(): void {
  const list = tables?.[language()];
  if (!list) return;
  const table = list.find((one) => one.id === chosenTable) ?? (list[0] as Table);
  $("tables").replaceChildren(
    ...list.map((one) => {
      const button = element("button", one.title);
      button.type = "button";
      button.setAttribute("aria-pressed", String(one.id === table.id));
      button.addEventListener("click", () => {
        chosenTable = one.id;
        drawTable();
        ($("tables").querySelector('[aria-pressed="true"]') as HTMLElement).focus();
      });
      return button;
    }),
  );
  $("table-title").textContent = table.title;
  $("table-note").textContent = table.note;
  $("table").replaceChildren(sortable(table.heads, table.rows));
}

// ---- Tabs and language ----

const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
function show(tab: HTMLButtonElement): void {
  for (const one of tabs) {
    one.setAttribute("aria-selected", String(one === tab));
    one.tabIndex = one === tab ? 0 : -1;
    $(one.getAttribute("aria-controls") as string).hidden = one !== tab;
  }
  if (tab.id === "tab-how") drawLattice();
}
for (const [at, tab] of tabs.entries()) {
  tab.addEventListener("click", () => {
    show(tab);
    history.replaceState(history.state, "", `#${tab.getAttribute("aria-controls")}`);
  });
  tab.addEventListener("keydown", (event) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = tabs[(at + step + tabs.length) % tabs.length] as HTMLButtonElement;
    next.focus();
    next.click();
  });
}
const fromAddress = () =>
  show(tabs.find((tab) => `#${tab.getAttribute("aria-controls")}` === location.hash) ?? (tabs[0] as HTMLButtonElement));
addEventListener("hashchange", fromAddress);

function speak(): void {
  for (const node of document.querySelectorAll<HTMLElement>("[data-say]"))
    node.textContent = say(node.dataset.say as Key);
  for (const node of document.querySelectorAll<HTMLElement>("[data-say-label]"))
    node.setAttribute("aria-label", say(node.dataset.sayLabel as Key));
  const folder = language() === "ja" ? "ja/" : "";
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-docs]")) link.href = `docs/${folder}`;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-guide]"))
    link.href = `docs/${folder}guides/${link.dataset.guide}.html`;
  const header = document.querySelector("kazoku-page-header") as HTMLElement & { texts: unknown };
  header.texts = Object.fromEntries(
    Object.entries(WORDS).map(([name, words]) => [
      name,
      { name: "Kirimoji", what: words.what, description: words.description },
    ]),
  );
  const credits = document.querySelector("kazoku-page-credits") as HTMLElement & { credits: unknown };
  credits.credits = Object.fromEntries(
    Object.entries(WORDS).map(([name, words]) => [
      name,
      words.credits,
    ]),
  );
  $("examples").replaceChildren(
    ...EXAMPLES.map(([id, example]) => {
      const button = element("button", EXAMPLE_NAMES[language()][id]);
      button.type = "button";
      button.className = "fam-button";
      button.addEventListener("click", () => {
        text.value = example;
        drawResult();
      });
      return button;
    }),
  );
  if (!model) $("status").textContent = say("loading");
  drawResult();
  drawLattice();
  drawTable();
}
new MutationObserver(speak).observe(document.documentElement, { attributeFilter: ["lang"] });

text.addEventListener("input", drawResult);
for (const [group, apply] of [
  ["views", (button: HTMLElement) => (view = button.dataset.view as string)],
  ["units", (button: HTMLElement) => (units = button.dataset.units as "short" | "long")],
] as const) {
  $(group).addEventListener("click", (event) => {
    const button = (event.target as Element).closest("button");
    if (!button) return;
    pressed($(group), button);
    apply(button);
    drawResult();
  });
}

fromAddress();
speak();

void fetch("tables.json")
  .then((response) => response.json())
  .then((loaded) => {
    tables = loaded;
    drawTable();
  });
// The dictionary is the large part, so the page is drawn before it is asked for.
void import("../dist/models/m.js")
  .then(({ default: data }) => openModel(data))
  .then((opened) => {
    model = opened;
    drawResult();
    drawLattice();
  })
  .catch(() => {
    $("status").textContent = say("failed");
  });
