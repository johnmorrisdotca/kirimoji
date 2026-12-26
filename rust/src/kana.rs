use crate::unicode::nfkc;

/// Katakana as hiragana; everything else as it is.
pub(crate) fn hiragana(text: &str) -> String {
    text.chars()
        .map(|c| if ('ァ'..='ヶ').contains(&c) { char::from_u32(c as u32 - 0x60).unwrap_or(c) } else { c })
        .collect()
}

/// Hiragana as katakana; everything else as it is.
pub(crate) fn katakana(text: &str) -> String {
    text.chars()
        .map(|c| if ('ぁ'..='ゖ').contains(&c) { char::from_u32(c as u32 + 0x60).unwrap_or(c) } else { c })
        .collect()
}

pub(crate) fn all_kana(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| matches!(c, 'ぁ'..='ゖ' | 'ァ'..='ヺ' | 'ー'))
}

/// Whether a word is written in kana alone, in either width.
pub(crate) fn is_kana(text: &str) -> bool {
    all_kana(&nfkc(text))
}
