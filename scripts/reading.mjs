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

// The vowel that would make the one before it long if it were said with it: the ウ of オウ, but not in ミズウミ.
const lengthens = { ア: "ア", ウ: "ウ", エ: "エ", オ: "ウオ" };

/** A reading with ' before each vowel that only looks long: the way of saying it keeps the two apart. */
export function markApart(reading, said) {
  if (said.length !== reading.length) return reading;
  let out = "";
  for (let i = 0; i < reading.length; i++) {
    const c = reading[i];
    if (said[i] !== "ー" && lengthens[rowOf.get(reading[i - 1])]?.includes(c)) out += "'";
    out += c;
  }
  return out;
}

const unvoiced = (kana) => longVowels(kana).normalize("NFD").replace(/[\u3099\u309a]/g, "");

/**
 * How kana spells a word, from how the dictionary says it is pronounced (ツズク, オーイ, ユー) and the spelling of its
 * dictionary form (ツヅク, オオイ, イウ), which keeps what pronunciation loses: づ and ぢ, おお against おう, いう.
 */
export function spell(said, lemma) {
  let out = "";
  // 言う is said ゆー and written いう.
  const speaks = lemma.startsWith("イ") && said.startsWith("ユ");
  if (speaks) said = said.replace(/^ユー/, "イウ");
  for (let i = 0; i < said.length; i++) {
    let c = said[i];
    // The lemma speaks only as far as it is the same word as what is said.
    const l = unvoiced(lemma.slice(0, i)) === unvoiced(said.slice(0, i).replace(/^ユ/, "イ")) ? (lemma[i] ?? "") : "";
    if (speaks && i === 0) c = "イ";
    else if (c === "ー") {
      const row = rowOf.get(out.at(-1));
      const same = l !== "" && longVowels(lemma.slice(0, i + 1)) === longVowels(said.slice(0, i + 1));
      if (same) c = l;
      else if (row) c = { ア: "ア", イ: "イ", ウ: "ウ", エ: "イ", オ: "ウ" }[row];
    } else if (c === "ズ" && (l === "ヅ" || l === "ツ")) c = "ヅ";
    else if (c === "ジ" && (l === "ヂ" || l === "チ")) c = "ヂ";
    else if ((c === "ワ" && l === "ハ") || (c === "エ" && l === "ヘ")) c = l;
    out += c;
  }
  return out;
}

const written = /^[ぁ-ゖァ-ヺー〜～]+$/;

export function readingOf(surface, lForm, pron) {
  const said = pron && pron !== "*" ? pron : "";
  // Kana spells itself; a wave drawn after it (よ〜) is a long sound, not another vowel.
  if (written.test(surface)) return markApart(toKatakana(surface.replace(/[〜～]/g, "ー")), said);
  if (!said) return "";
  const out = [...spell(said, lForm && lForm !== "*" ? lForm : "")];
  // The kana written after and before the kanji say how that part is spelled: 近づく, 大通り.
  const match = (kana, at) => {
    const c = toKatakana(kana);
    if (/[ァ-ヺ]/.test(c) && out[at] && unvoiced(out[at]) === unvoiced(c)) out[at] = c;
    else return false;
    return true;
  };
  const letters = [...surface];
  for (let i = 1; i <= letters.length && match(letters.at(-i), out.length - i); i++);
  for (let i = 0; i < letters.length && match(letters[i], i); i++);
  return markApart(out.join(""), said);
}
