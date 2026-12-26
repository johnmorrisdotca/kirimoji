//! The text as the dictionary writes it, and where each character of it came from. All places are in UTF-16 units, as
//! the model's trie has them.

use crate::unicode::{is_mark, is_space, nfc};

pub(crate) struct Normalized {
    pub text: Vec<u16>,
    /// `at[i]` is the offset in the original text of unit `i`; `at[text.len()]` is the original length.
    pub at: Vec<u32>,
}

const HALF_KANA: &str = "｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
const FULL_KANA: &str =
    "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン";
const VOICEABLE: &str = "カキクケコサシスセソタチツテトハヒフヘホ";

pub(crate) fn normalize(input: &str) -> Normalized {
    let units: Vec<u16> = input.encode_utf16().collect();
    let mut text = Vec::with_capacity(units.len());
    let mut at = Vec::with_capacity(units.len() + 1);
    let mut i = 0;
    while i < units.len() {
        let mut code = units[i];
        let from = i;
        if (0x21..=0x7e).contains(&code) {
            code += 0xfee0;
        } else if (0xff61..=0xff9d).contains(&code) {
            // The two lists are in step, and each character is one unit.
            let index = usize::from(code - 0xff61);
            debug_assert_eq!(HALF_KANA.chars().count(), FULL_KANA.chars().count());
            let mut c = FULL_KANA.chars().nth(index).map_or(code, |c| c as u16);
            let mark = units.get(i + 1).copied();
            let is = |list: &str, c: u16| list.encode_utf16().any(|u| u == c);
            if mark == Some('ﾞ' as u16) && (is(VOICEABLE, c) || c == 'ウ' as u16) {
                c = if c == 'ウ' as u16 { 'ヴ' as u16 } else { c + 1 };
                i += 1;
            } else if mark == Some('ﾟ' as u16) && is("ハヒフヘホ", c) {
                c += 2;
                i += 1;
            }
            code = c;
        }
        at.push(from as u32);
        text.push(code);
        i += 1;
    }
    at.push(units.len() as u32);
    Normalized { text, at }
}

/// The text with every combining mark taken into the character before it; places are in UTF-16 units of each.
pub(crate) struct Composed {
    pub text: String,
    pub at: Vec<u32>,
}

pub(crate) fn compose(input: &str) -> Composed {
    let mut characters: Vec<String> = Vec::new();
    let mut starts: Vec<u32> = Vec::new();
    let mut offset = 0;
    let units = |s: &str| s.encode_utf16().count();
    for c in input.chars() {
        let mut taken = false;
        if let Some(before) = characters.last_mut() {
            let mut chars = before.chars();
            let blank = chars.next().is_some_and(is_space) && chars.next().is_none();
            // The keycap's frame is a mark, and stays: without it 1️⃣ would be the figure 1.
            if !blank && is_mark(c) && c != '\u{20e3}' {
                let mut both = before.clone();
                both.push(c);
                let one = nfc(&both);
                if units(&one) == units(before) {
                    *before = one;
                }
                taken = true;
            }
        }
        if !taken {
            characters.push(c.into());
            starts.push(offset);
        }
        offset += c.len_utf16() as u32;
    }
    let text = characters.concat();
    let mut at = Vec::new();
    for (c, &start) in characters.iter().zip(&starts) {
        for unit in 0..units(c) as u32 {
            at.push(start + unit);
        }
    }
    at.push(offset);
    Composed { text, at }
}
