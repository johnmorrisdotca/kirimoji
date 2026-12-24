// The model file: a JSON header, then the matrix and the word list as columns, which compress well.
// src/model.ts reads it.
import { checksum } from "../dist/checksum.js";
import { toKatakana } from "./reading.mjs";

export function pack({ words, unknown, costs, previousCount, nextCount }) {
  const sorted = [...words].sort((a, b) => (a.surface < b.surface ? -1 : a.surface > b.surface ? 1 : a.cost - b.cost));
  const pos = [...new Set([...sorted, ...unknown].map((w) => w.pos))];
  const posOf = new Map(pos.map((p, i) => [p, i]));
  const byte = () => [];
  const shared = byte();
  const added = byte();
  const previous = [];
  const next = [];
  const cost = [];
  const kind = byte();
  const readingKind = byte();
  const baseKind = byte();
  const baseCut = byte();
  let surfaces = "";
  let readings = "";
  let bases = "";
  let last = "";
  for (const word of sorted) {
    let same = 0;
    while (same < 255 && same < last.length && same < word.surface.length && last[same] === word.surface[same]) same++;
    const rest = word.surface.slice(same);
    shared.push(same);
    added.push(rest.length);
    surfaces += rest;
    last = word.surface;
    previous.push(word.previous);
    next.push(word.next);
    cost.push(Math.round(word.cost / 64));
    kind.push(posOf.get(word.pos));
    // 0: none. 1: the surface in katakana. 2: written out.
    const code = word.reading === "" ? 0 : word.reading === toKatakana(word.surface) ? 1 : 2;
    readingKind.push(code);
    if (code === 2) readings += `${word.reading}\n`;
    // 0: the surface. 1: cut some characters off the end of the surface and add others.
    if (word.base === word.surface) baseKind.push(0);
    else {
      let keep = 0;
      while (keep < word.base.length && keep < word.surface.length && word.base[keep] === word.surface[keep]) keep++;
      baseKind.push(1);
      baseCut.push(word.surface.length - keep);
      bases += `${word.base.slice(keep)}\n`;
    }
  }
  const utf8 = (s) => new TextEncoder().encode(s);
  const split = (values) => {
    const out = new Uint8Array(values.length * 2);
    values.forEach((v, i) => {
      out[i] = v & 255;
      out[values.length + i] = (v >> 8) & 255;
    });
    return out;
  };
  const sections = [
    split(Array.from(costs, (c) => Math.round(c / 64))),
    Uint8Array.from(shared),
    Uint8Array.from(added),
    utf8(surfaces),
    split(previous),
    split(next),
    split(cost),
    Uint8Array.from(kind),
    Uint8Array.from(readingKind),
    utf8(readings),
    Uint8Array.from(baseKind),
    Uint8Array.from(baseCut),
    utf8(bases),
  ];
  const header = utf8(
    JSON.stringify({
      format: 2,
      words: sorted.length,
      previousCount,
      nextCount,
      pos,
      unknown: unknown.map((u) => [u.category, u.previous, u.next, Math.round(u.cost / 64), posOf.get(u.pos)]),
      sections: sections.map((s) => s.length),
    }),
  );
  // The last four bytes are the sum of all before them.
  const total = 4 + header.length + sections.reduce((a, s) => a + s.length, 0) + 4;
  const out = new Uint8Array(total);
  new DataView(out.buffer).setUint32(0, header.length, true);
  out.set(header, 4);
  let at = 4 + header.length;
  for (const s of sections) {
    out.set(s, at);
    at += s.length;
  }
  new DataView(out.buffer).setUint32(at, checksum(out.subarray(0, at)), true);
  return out;
}
