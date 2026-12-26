// Texts and their normal forms as this engine gives them, for the Rust test of src/unicode.rs.
// usage: node scripts/rust-forms.mjs out.tsv, then KIRIMOJI_FORMS=out.tsv cargo test forms
import { writeFileSync } from "node:fs";

const hex = (s) => Array.from(s, (c) => c.codePointAt(0).toString(16)).join(" ");
const lines = [];
const add = (s) => lines.push(`${hex(s)}\t${hex(s.normalize("NFC"))}\t${hex(s.normalize("NFKC"))}`);
const points = [];
for (let c = 0; c <= 0x10ffff; c++) if (c < 0xd800 || c > 0xdfff) points.push(c);
for (const c of points) add(String.fromCodePoint(c));
// Marks and whatever composes, in every order.
const lively = points.filter((c) => {
  const s = String.fromCodePoint(c);
  return /\p{M}/u.test(s) || s.normalize("NFKD") !== s || (c >= 0x1100 && c <= 0x11ff);
});
const bases = points.filter((c) => c < 0x3400 || (c >= 0xac00 && c < 0xac40) || (c >= 0xf900 && c < 0x10000));
let seed = 1;
const next = (n) => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return (seed >>> 8) % n;
};
for (let i = 0; i < 300000; i++) {
  let s = "";
  for (let n = 1 + next(5); n > 0; n--) {
    const from = next(3) === 0 ? bases : lively;
    s += String.fromCodePoint(from[next(from.length)]);
  }
  add(s);
}
writeFileSync(process.argv[2], `${lines.join("\n")}\n`);
console.log(lines.length);
