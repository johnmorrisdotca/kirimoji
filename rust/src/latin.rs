//! Kana in Latin letters, by the Hepburn system as it is commonly written today.

use std::collections::{HashMap, HashSet};
use std::sync::OnceLock;

/// The sound of one kana, or of two said as one; the second is 0 for one.
type Table = HashMap<(u16, u16), String>;

fn table() -> &'static Table {
    static TABLE: OnceLock<Table> = OnceLock::new();
    TABLE.get_or_init(|| {
        let key = |kana: &str| {
            let mut units = kana.encode_utf16();
            (units.next().unwrap_or(0), units.next().unwrap_or(0))
        };
        let mut table = Table::new();
        for (kana, latin) in [
            ("あいうえお", "a i u e o"),
            ("かきくけこ", "ka ki ku ke ko"),
            ("がぎぐげご", "ga gi gu ge go"),
            ("さしすせそ", "sa shi su se so"),
            ("ざじずぜぞ", "za ji zu ze zo"),
            ("たちつてと", "ta chi tsu te to"),
            ("だぢづでど", "da ji zu de do"),
            ("なにぬねの", "na ni nu ne no"),
            ("はひふへほ", "ha hi fu he ho"),
            ("ばびぶべぼ", "ba bi bu be bo"),
            ("ぱぴぷぺぽ", "pa pi pu pe po"),
            ("まみむめも", "ma mi mu me mo"),
            ("やゆよ", "ya yu yo"),
            ("らりるれろ", "ra ri ru re ro"),
            ("わゐゑを", "wa i e o"),
            ("ぁぃぅぇぉゃゅょゎ", "a i u e o ya yu yo wa"),
            ("ゔゕゖ", "vu ka ke"),
        ] {
            for (c, sound) in kana.chars().zip(latin.split(' ')) {
                table.insert(key(&c.to_string()), sound.into());
            }
        }
        // Two kana said as one: きゃ kya, しゃ sha, and the sounds of borrowed words.
        for c in "きぎにひびぴみり".chars() {
            let sound = table.get(&key(&c.to_string())).cloned().unwrap_or_default();
            let head = &sound[..sound.len().saturating_sub(1)];
            for (small, end) in [('ゃ', "ya"), ('ゅ', "yu"), ('ょ', "yo"), ('ぇ', "ye")] {
                table.insert(key(&format!("{c}{small}")), format!("{head}{end}"));
            }
        }
        for (c, head) in [('し', "sh"), ('じ', "j"), ('ち', "ch"), ('ぢ', "j")] {
            for (small, end) in [('ゃ', "a"), ('ゅ', "u"), ('ょ', "o"), ('ぇ', "e")] {
                table.insert(key(&format!("{c}{small}")), format!("{head}{end}"));
            }
        }
        for (c, head) in [('ふ', "f"), ('ゔ', "v"), ('つ', "ts")] {
            for (small, end) in [('ぁ', "a"), ('ぃ', "i"), ('ぇ', "e"), ('ぉ', "o")] {
                table.insert(key(&format!("{c}{small}")), format!("{head}{end}"));
            }
        }
        for (kana, latin) in [
            ("てぃ", "ti"),
            ("でぃ", "di"),
            ("とぅ", "tu"),
            ("どぅ", "du"),
            ("でゅ", "dyu"),
            ("てゅ", "tyu"),
            ("ふゅ", "fyu"),
            ("うぃ", "wi"),
            ("うぇ", "we"),
            ("うぉ", "wo"),
            ("いぇ", "ye"),
        ] {
            table.insert(key(kana), latin.into());
        }
        table
    })
}

fn is_one_of(list: &str, unit: u16) -> bool {
    list.encode_utf16().any(|u| u == unit)
}

/// One word, or several joined, in Latin letters. `kana` is in UTF-16 units; `apart` holds the offsets in it where a
/// long vowel must not be made of what stands on both sides.
pub(crate) fn to_latin(kana: &[u16], apart: &HashSet<usize>) -> String {
    let table = table();
    let one = |unit: u16| table.get(&(unit, 0));
    // The last sound is held apart: it may still be lengthened.
    let mut out: Vec<u16> = Vec::new();
    let mut last: Vec<u16> = Vec::new();
    let mut double = false;
    let mut i = 0;
    while i < kana.len() {
        let c = kana[i];
        if c == 'っ' as u16 {
            double = true;
            i += 1;
            continue;
        }
        let vowel = last.last().copied();
        // おう and おお are ō. えい and いい stay as written, as Hepburn has them.
        let lengthens = match vowel.and_then(|v| char::from_u32(u32::from(v))) {
            Some('a') => "あ",
            Some('u') => "う",
            Some('e') => "え",
            Some('o') => "うお",
            _ => "",
        };
        if c == 'ー' as u16 || (!apart.contains(&i) && is_one_of(lengthens, c)) {
            let macron = match vowel.and_then(|v| char::from_u32(u32::from(v))) {
                Some('a') => Some('ā'),
                Some('i') => Some('ī'),
                Some('u') => Some('ū'),
                Some('e') => Some('ē'),
                Some('o') => Some('ō'),
                _ => None,
            };
            if let Some(macron) = macron {
                last.pop();
                last.push(macron as u16);
            }
            i += 1;
            continue;
        }
        if c == 'ん' as u16 {
            // n' before a vowel or y, so that こんや (kon'ya) is not こにゃ (konya).
            let next = kana.get(i + 1).and_then(|&n| one(n));
            out.append(&mut last);
            let said = if next.is_some_and(|n| n.starts_with(['a', 'i', 'u', 'e', 'o', 'y'])) { "n'" } else { "n" };
            last.extend(said.encode_utf16());
            i += 1;
            continue;
        }
        // A second unit of 0 is how the table holds one kana, so a text with NUL must not be asked as a pair.
        let pair = kana.get(i + 1).filter(|&&n| n != 0).and_then(|&n| table.get(&(c, n)));
        let sound: Vec<u16> = match pair.or_else(|| one(c)) {
            Some(sound) => sound.encode_utf16().collect(),
            None => vec![c],
        };
        if pair.is_some() {
            i += 1;
        }
        // っ doubles the consonant that follows; before ch it is t: まっちゃ is matcha.
        out.append(&mut last);
        if double && !is_one_of("aiueon", sound[0]) {
            out.push(if sound.starts_with(&['c' as u16, 'h' as u16]) { 't' as u16 } else { sound[0] });
        }
        double = false;
        last = sound;
        i += 1;
    }
    out.append(&mut last);
    String::from_utf16_lossy(&out)
}
