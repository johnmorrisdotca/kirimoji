// On a page of the documentation: puts a live graph in the place of each picture of figures. The picture stays for GitHub, npm
// and pages without scripts.
import { graph, type Tables } from "./graph.js";

const pictures = [...document.querySelectorAll<HTMLImageElement>('main img[src*="images/"]')];
if (pictures.length) {
  const language = document.documentElement.lang.startsWith("ja") ? "ja" : "en";
  const tables: Tables = await (await fetch(new URL("tables.json", import.meta.url))).json();
  document.head.append(
    Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: new URL("graph.css", import.meta.url).href,
    }),
  );
  for (const picture of pictures) {
    const name = /\/images\/([\w-]+?)(?:\.ja)?\.svg$/.exec(picture.src)?.[1] ?? "";
    const { table: id, column } = tables.pictures[name] ?? {};
    const table = tables[language].find((one) => one.id === id);
    if (table) (picture.closest("p") ?? picture).replaceWith(graph(table, language, column));
  }
}
