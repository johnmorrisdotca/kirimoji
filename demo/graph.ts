export interface Cell {
  words: string;
  value: string | number | null;
}
export interface Table {
  id: string;
  title: string;
  note: string;
  heads: string[];
  /** The column the rows come sorted by. */
  sortedBy?: number;
  /** The columns a graph can show, and whether a smaller figure is better. Left out of a table that has no graph. */
  graph?: { column: number; lower: boolean }[];
  rows: { ours: boolean; cells: Cell[] }[];
}
export interface Tables {
  en: Table[];
  ja: Table[];
  /** Which graph stands for which picture in the documentation. */
  pictures: Record<string, { table: string; column: number }>;
}

const SAY = {
  en: { lower: "Smaller is better", higher: "Larger is better", measure: "What the graph shows" },
  ja: { lower: "小さいほど良い", higher: "大きいほど良い", measure: "グラフに表示する項目" },
};

const element = (name: string, className: string, ...children: (Node | string)[]) => {
  const node = document.createElement(name);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

/** Bars for one column of a table, the best first, with a button for each column. A bar shows the package's other figures too. */
export function graph(table: Table, language: "en" | "ja", first?: number): HTMLElement {
  const columns = table.graph ?? [];
  const say = SAY[language];
  const title = element("figcaption", "");
  const list = element("ol", "graph-bars");
  const better = element("p", "graph-better");
  const choices = element("fieldset", "fam-seg graph-choices");
  choices.setAttribute("aria-label", say.measure);

  const draw = (at: number, lower: boolean) => {
    const rows = table.rows
      .flatMap((row) => {
        const { value, words } = row.cells[at] as Cell;
        return typeof value === "number" ? [{ row, value, words }] : [];
      })
      .sort((a, b) => (lower ? a.value - b.value : b.value - a.value));
    const most = Math.max(...rows.map(({ value }) => value));
    title.textContent = `${table.title}${language === "ja" ? "：" : ": "}${table.heads[at]}`;
    better.textContent = lower ? say.lower : say.higher;
    list.replaceChildren(
      ...rows.map(({ row, value, words }) => {
        const bar = element("span", "graph-bar");
        bar.style.setProperty("--long", String(most ? value / most : 0));
        const others = element("dl", "graph-card");
        for (const { column } of columns)
          others.append(
            element("dt", "", table.heads[column] as string),
            element("dd", "", (row.cells[column] as Cell).words),
          );
        const item = element(
          "li",
          "",
          element("span", "graph-name", (row.cells[0] as Cell).words),
          element("span", "graph-track", bar),
          element("span", "graph-value", words),
          others,
        );
        item.tabIndex = 0;
        if (row.ours) item.dataset["ours"] = "";
        return item;
      }),
    );
    for (const button of choices.children)
      button.setAttribute("aria-pressed", String((button as HTMLElement).dataset["column"] === String(at)));
  };

  for (const { column, lower } of columns) {
    const button = element("button", "", table.heads[column] as string) as HTMLButtonElement;
    button.type = "button";
    button.dataset["column"] = String(column);
    button.addEventListener("click", () => draw(column, lower));
    choices.append(button);
  }
  const start = columns.find(({ column }) => column === first) ?? columns[0];
  if (start) draw(start.column, start.lower);
  return element("figure", "graph", title, choices, better, list);
}
