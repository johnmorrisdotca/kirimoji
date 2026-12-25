//! The character classes and normal forms (UAX #15) the TypeScript version gets from its engine.

use crate::tables::{CANONICAL, CLASSES, COMPATIBILITY, HAN, HIRAGANA, KATAKANA, MARK, NUMBER, PAIRS, PICTOGRAPHIC};

fn within(table: &[(u32, u32)], c: char) -> bool {
    let c = c as u32;
    let after = table.partition_point(|&(first, _)| first <= c);
    after > 0 && c <= table[after - 1].1
}

pub(crate) fn is_mark(c: char) -> bool {
    // Nearly every character of a Japanese text is in one of these stretches, which hold no mark, and every text is
    // looked through: they are answered without the table.
    let plain = matches!(c, '\u{3030}'..='\u{3098}' | '\u{309b}'..='\u{9fff}' | '\u{3000}'..='\u{3029}' | '\u{ff00}'..='\u{ffef}');
    c >= '\u{300}' && !plain && within(MARK, c)
}
pub(crate) fn is_han(c: char) -> bool {
    within(HAN, c)
}
pub(crate) fn is_hiragana(c: char) -> bool {
    within(HIRAGANA, c)
}
pub(crate) fn is_katakana(c: char) -> bool {
    within(KATAKANA, c)
}
pub(crate) fn is_number(c: char) -> bool {
    within(NUMBER, c)
}
pub(crate) fn is_pictographic(c: char) -> bool {
    within(PICTOGRAPHIC, c)
}

/// What a regular expression's `\s` matches in JavaScript.
pub(crate) fn is_space(c: char) -> bool {
    matches!(
        c,
        '\t'..='\r'
            | ' '
            | '\u{a0}'
            | '\u{1680}'
            | '\u{2000}'..='\u{200a}'
            | '\u{2028}'
            | '\u{2029}'
            | '\u{202f}'
            | '\u{205f}'
            | '\u{3000}'
            | '\u{feff}'
    )
}

const S_BASE: u32 = 0xac00;
const L_BASE: u32 = 0x1100;
const V_BASE: u32 = 0x1161;
const T_BASE: u32 = 0x11a7;
const L_COUNT: u32 = 19;
const V_COUNT: u32 = 21;
const T_COUNT: u32 = 28;
const S_COUNT: u32 = L_COUNT * V_COUNT * T_COUNT;

fn class(c: char) -> u8 {
    match CLASSES.binary_search_by_key(&(c as u32), |&(point, _)| point) {
        Ok(at) => CLASSES[at].1,
        Err(_) => 0,
    }
}

fn decompose(c: char, table: &[(u32, &str)], out: &mut Vec<char>) {
    let point = c as u32;
    if (S_BASE..S_BASE + S_COUNT).contains(&point) {
        let s = point - S_BASE;
        let jamo = [L_BASE + s / (V_COUNT * T_COUNT), V_BASE + s % (V_COUNT * T_COUNT) / T_COUNT, T_BASE + s % T_COUNT];
        let count = if s % T_COUNT == 0 { 2 } else { 3 };
        out.extend(jamo.iter().take(count).filter_map(|&j| char::from_u32(j)));
        return;
    }
    match table.binary_search_by_key(&point, |&(from, _)| from) {
        Ok(at) => out.extend(table[at].1.chars()),
        Err(_) => out.push(c),
    }
}

fn pair(first: char, second: char) -> Option<char> {
    let (a, b) = (first as u32, second as u32);
    if (L_BASE..L_BASE + L_COUNT).contains(&a) && (V_BASE..V_BASE + V_COUNT).contains(&b) {
        return char::from_u32(S_BASE + ((a - L_BASE) * V_COUNT + (b - V_BASE)) * T_COUNT);
    }
    if (S_BASE..S_BASE + S_COUNT).contains(&a)
        && (a - S_BASE) % T_COUNT == 0
        && (T_BASE + 1..T_BASE + T_COUNT).contains(&b)
    {
        return char::from_u32(a + b - T_BASE);
    }
    let at = PAIRS.binary_search_by_key(&(a, b), |&(x, y, _)| (x, y)).ok()?;
    char::from_u32(PAIRS[at].2)
}

fn normal(text: &str, table: &[(u32, &str)]) -> String {
    let mut chars = Vec::with_capacity(text.len());
    for c in text.chars() {
        decompose(c, table, &mut chars);
    }
    // Marks side by side are put in the order of their classes.
    let classes: Vec<u8> = chars.iter().map(|&c| class(c)).collect();
    let mut ordered: Vec<(u8, char)> = classes.into_iter().zip(chars).collect();
    let mut at = 0;
    while at < ordered.len() {
        if ordered[at].0 == 0 {
            at += 1;
            continue;
        }
        let end = ordered[at..].iter().position(|&(class, _)| class == 0).map_or(ordered.len(), |n| at + n);
        ordered[at..end].sort_by_key(|&(class, _)| class);
        at = end;
    }
    // Each is joined to the last starter before it, unless something stands in the way.
    let mut out: Vec<char> = Vec::with_capacity(ordered.len());
    let mut starter: Option<usize> = None;
    let mut last_class = 0;
    for (class, c) in ordered {
        if let Some(s) = starter {
            let beside = out.len() == s + 1;
            if beside || (last_class != 0 && last_class < class) {
                if let Some(joined) = pair(out[s], c) {
                    out[s] = joined;
                    continue;
                }
            }
        }
        if class == 0 {
            starter = Some(out.len());
        }
        last_class = class;
        out.push(c);
    }
    out.into_iter().collect()
}

/// Whether the text is its own compatibility form, which most is: the kana, the kanji and printable ASCII.
fn plainly_normal(text: &str) -> bool {
    text.chars().all(|c| matches!(c, ' '..='~' | 'ぁ'..='ゖ' | 'ァ'..='ヺ' | 'ー' | '一'..='鿿' | '々' | '。' | '、'))
}

pub(crate) fn nfc(text: &str) -> String {
    normal(text, CANONICAL)
}

pub(crate) fn nfkc(text: &str) -> std::borrow::Cow<'_, str> {
    if plainly_normal(text) {
        text.into()
    } else {
        normal(text, COMPATIBILITY).into()
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn marks_as_the_table_has_them() {
        for c in '\0'..=char::MAX {
            assert_eq!(super::is_mark(c), super::within(crate::tables::MARK, c), "{:x}", c as u32);
        }
    }

    use super::*;

    /// `KIRIMOJI_FORMS` names a file of lines "text TAB nfc TAB nfkc", each as hexadecimal code points, made by
    /// `scripts/rust-forms.mjs`.
    #[test]
    fn forms_are_those_of_the_engine() {
        let Ok(path) = std::env::var("KIRIMOJI_FORMS") else { return };
        let decode = |field: &str| -> String {
            field.split(' ').map(|h| char::from_u32(u32::from_str_radix(h, 16).expect("hex")).expect("char")).collect()
        };
        let lines = std::fs::read_to_string(path).expect("the file of forms");
        let mut checked = 0;
        for line in lines.lines() {
            let fields: Vec<String> = line.split('\t').map(decode).collect();
            assert_eq!(nfc(&fields[0]), fields[1], "NFC of {line}");
            assert_eq!(nfkc(&fields[0]), fields[2].as_str(), "NFKC of {line}");
            checked += 1;
        }
        println!("{checked} texts");
    }
}
