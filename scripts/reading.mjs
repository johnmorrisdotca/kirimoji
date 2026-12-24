// UniDic gives how a word is said (ジューミン), and furigana needs how it is written in kana (ジュウミン).
export const toKatakana = (text) => text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

const rows = {
  ア: "アカガサザタダナハバパマヤャラワァ",
  イ: "イキギシジチヂニヒビピミリィ",
  ウ: "ウクグスズツヅヌフブプムユュルゥヴ",
  エ: "エケゲセゼテデネヘベペメレェ",
  オ: "オコゴソゾトドノホボポモヨョロヲォ",
};
const rowOf = new Map(Object.entries(rows).flatMap(([row, kana]) => [...kana].map((c) => [c, row])));

/** One spelling for every way of writing a long vowel, so that two readings can be compared. */
export function longVowels(kana) {
  let out = "";
  let row = "";
  for (const c of kana.replace(/ヅ/g, "ズ").replace(/ヂ/g, "ジ")) {
    const long =
      c === "ー" ||
      (row === "オ" && (c === "ウ" || c === "オ")) ||
      (row === "エ" && (c === "イ" || c === "エ")) ||
      (row !== "" && c === row && row !== "エ" && row !== "オ");
    out += long ? "ー" : c;
    if (!long) row = rowOf.get(c) ?? "";
  }
  return out;
}

export function readingOf(surface, lForm, pron) {
  if (/^[ぁ-ゖァ-ヺー]+$/.test(surface)) return toKatakana(surface);
  if (!pron || pron === "*") return "";
  if (!pron.includes("ー")) return pron;
  if (lForm && longVowels(lForm) === longVowels(pron)) return lForm;
  let out = "";
  for (const c of pron) {
    const row = rowOf.get(out.at(-1));
    out += c === "ー" && row ? { ア: "ア", イ: "イ", ウ: "ウ", エ: "イ", オ: "ウ" }[row] : c;
  }
  return out;
}
