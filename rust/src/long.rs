//! The dictionary's words are short units: 図書館 is 図書 and 館, 日本人 日本 and 人. A long word is what stands around a
//! noun taken with it: a prefix before and suffixes after, and the nouns of one kanji that end a compound.

use crate::numbers::is_number;
use crate::word::Word;

/// Whether a text is one of the words of a list set apart by spaces.
pub(crate) fn listed(list: &str, text: &str) -> bool {
    // By bytes, which is quicker than by characters and finds the same spaces.
    !text.is_empty() && list.as_bytes().split(|&b| b == b' ').any(|one| one == text.as_bytes())
}

/// Whether a text is one of the characters of a list.
pub(crate) fn one_of(list: &str, text: &str) -> bool {
    let mut chars = text.chars();
    matches!((chars.next(), chars.next()), (Some(c), None) if list.contains(c))
}

// What is said after a word and is no part of it: forms of address, plurals and "each", "for", "together".
const APART: &str = "さん ちゃん くん 君 様 氏 殿 たち ら 達 ども 等 ごと 毎 向け 付き 同士";
// Prefixes that make a phrase and no word: politeness, "the number", "about", "each", "the next".
const LOOSE: &str = "お ご 御 第 約 各 翌 全";
// Nouns of one kanji that close a compound and are read the same there: 洗濯機, 郵便局, 遊園地.
const CLOSING: &str =
    "機器局地室場店屋車券証書料費代品員長社部課団隊党派界型式率量額法論科業税権案図表剤材網線省庁館院署園庫語";
// Place endings stay apart from the name, as maps and address forms have them: 東京 都.
const PLACES: &str = "都道府県市区町村郡駅";

fn joins(before: &Word, word: &Word) -> bool {
    if before.end != word.start || is_number(&before.surface) || is_number(&word.surface) || before.counted {
        return false;
    }
    if before.pos == "接頭辞" {
        return !listed(LOOSE, &before.surface)
            && ["名詞", "形状詞", "動詞", "形容詞", "接尾辞"].iter().any(|p| word.pos.starts_with(p));
    }
    // 体中 and 一日中 end in じゅう, which is nothing but a part of the word before.
    let closes = one_of(CLOSING, &word.surface) || (word.surface == "中" && word.reading == "ジュウ");
    if !["名詞-普通名詞", "名詞-固有名詞", "接尾辞-名詞的", "形状詞"].iter().any(|p| before.pos.starts_with(p))
    {
        return false;
    }
    if !word.pos.starts_with("接尾辞-") && !(closes && word.pos == "名詞-普通名詞") {
        return false;
    }
    !listed(APART, &word.surface) && !(before.pos == "名詞-固有名詞" && one_of(PLACES, &word.surface))
}

/// The part of speech of a joined word: what its last part makes it.
fn pos_of<'m>(first: &Word<'m>, last: &Word<'m>) -> &'m str {
    if last.pos.starts_with("接尾辞-形状詞") {
        "形状詞-一般"
    } else if last.pos.starts_with("接尾辞-形容詞") {
        "形容詞-一般"
    } else if last.pos.starts_with("接尾辞-動詞") {
        "動詞-一般"
    } else if !last.pos.starts_with("接尾辞") && first.pos == "接頭辞" {
        last.pos
    } else {
        "名詞-普通名詞"
    }
}

fn join<'m>(input: &str, parts: &[Word<'m>]) -> Word<'m> {
    let first = &parts[0];
    let last = &parts[parts.len() - 1];
    let mut reading = String::new();
    let mut units = 0;
    let mut apart = Vec::new();
    for part in parts {
        apart.extend(part.apart.iter().map(|offset| units + offset));
        reading.push_str(&part.reading);
        units += part.reading.encode_utf16().count();
    }
    let surface = &input[first.start..last.end];
    // The surface without as much of its end as the last part has, then that part's dictionary form.
    let mut base = String::from(&surface[..surface.len().saturating_sub(last.surface.len())]);
    base.push_str(&last.base);
    if !parts.iter().all(|part| !part.reading.is_empty()) {
        reading.clear();
    }
    if reading.is_empty() {
        apart.clear();
    }
    Word {
        surface: surface.into(),
        start: first.start,
        end: last.end,
        reading,
        base,
        pos: pos_of(first, last),
        known: parts.iter().all(|part| part.known),
        apart,
        counted: false,
    }
}

/// The words with prefixes and suffixes taken into the word they belong to.
pub(crate) fn join_long<'m>(input: &str, mut words: Vec<Word<'m>>) -> Vec<Word<'m>> {
    let mut out = Vec::with_capacity(words.len());
    let mut i = 0;
    while i < words.len() {
        let mut end = i + 1;
        while end < words.len() && joins(&words[end - 1], &words[end]) {
            end += 1;
        }
        if end == i + 1 {
            out.push(words[i].clone());
        } else {
            out.push(join(input, &words[i..end]));
        }
        i = end;
    }
    words.clear();
    out
}
