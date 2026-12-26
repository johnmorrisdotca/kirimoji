//! The reading of a whole text, in hiragana, katakana or Latin letters.

use std::collections::HashSet;

use crate::kana::{hiragana, is_kana, katakana};
use crate::latin::to_latin;
use crate::long::{listed, one_of};
use crate::numbers::{is_counter, is_number};
use crate::unicode::{is_han, is_hiragana, is_katakana, is_number as is_numeral, nfkc};
use crate::word::Word;

/// How a reading is written.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum Script {
    /// ひらがな.
    #[default]
    Hiragana,
    /// カタカナ.
    Katakana,
    /// Latin letters, by the Hepburn system.
    Latin,
}

/// A stretch of the reading and where it came from: `&text[piece.start..piece.end]` is what `piece.text` reads.
#[derive(Clone, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub struct Piece {
    /// In bytes of the text.
    pub start: usize,
    /// In bytes of the text.
    pub end: usize,
    /// The reading.
    pub text: String,
    /// What stands before it: the white space of the input, or in Latin letters the space between words.
    pub space: String,
}

pub(crate) fn pieces(input: &str, words: &[Word], script: Script) -> Vec<Piece> {
    if script == Script::Latin {
        return latin(input, words);
    }
    let mut at = 0;
    words
        .iter()
        .map(|word| {
            let space = input[at..word.start].into();
            at = word.end;
            let kana = kana_of(word);
            let text = if script == Script::Hiragana { hiragana(&kana) } else { katakana(&kana) };
            Piece { start: word.start, end: word.end, text, space }
        })
        .collect()
}

/// What is read: kanji, kana and figures. Latin letters and marks stay as written.
fn spoken(text: &str) -> bool {
    text.chars().any(|c| is_numeral(c) || is_han(c) || is_hiragana(c) || is_katakana(c) || c == '々' || c == 'ー')
}

/// A word in kana where it is known how it is read, and as it is written where it is not.
fn kana_of(word: &Word) -> String {
    // A sign that counts is said: 5% is ごパーセント.
    if !spoken(&word.surface) {
        return if word.counted { word.reading.clone() } else { word.surface.clone() };
    }
    if is_kana(&word.surface) {
        return nfkc(&word.surface).into_owned();
    }
    if word.reading.is_empty() {
        word.surface.clone()
    } else {
        word.reading.clone()
    }
}

// Nouns of one kanji that make one word with the noun before them, in the reading they have then: 郵便局 yūbinkyoku.
const ENDINGS: &str = "局:キョク 館:カン 所:ショ,ジョ 場:ジョウ 室:シツ 員:イン 者:シャ 家:カ 品:ヒン 費:ヒ 料:リョウ \
書:ショ 券:ケン 機:キ 器:キ 力:リョク 性:セイ 化:カ 的:テキ 語:ゴ 人:ジン,ニン 院:イン 園:エン 校:コウ 社:シャ 部:ブ 課:カ \
会:カイ 車:シャ 店:テン 屋:ヤ";

/// Signs typed as one byte: no space is put beside one where the text had none.
fn sign(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| c.is_ascii_punctuation())
}

fn printable_ascii(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| c.is_ascii_graphic())
}

fn inflects(pos: &str) -> bool {
    ["動詞", "形容詞", "助動詞"].iter().any(|p| pos.starts_with(p))
}

/// Whether a word is written onto the one before it in Latin letters, and with what between them.
fn joint(before: &Word, word: &Word) -> Option<&'static str> {
    if before.end != word.start {
        return None;
    }
    // What was written together in Latin letters and marks stays together.
    if !spoken(&before.surface)
        && !spoken(&word.surface)
        && printable_ascii(&nfkc(&before.surface))
        && printable_ascii(&nfkc(&word.surface))
    {
        return Some("");
    }
    if before.pos.starts_with("補助記号") {
        return None;
    }
    let (pos, surface) = (word.pos, word.surface.as_str());
    if before.pos.starts_with("接頭辞") {
        return Some("");
    }
    // 中 that means all through is one word with what stands before it: ichinichijū, sekaijū.
    if surface == "中" && word.reading == "ジュウ" {
        return Some("");
    }
    if is_number(&before.surface) && (is_number(surface) || (is_counter(surface) && surface != "円")) {
        return Some("");
    }
    // The past and te forms that sound だ and で are part of their verb, as た and て are: 読んだ yonda.
    if before.pos.starts_with("動詞") && before.reading.ends_with(['ン', 'イ']) && listed("だ だら だり", surface)
    {
        return Some("");
    }
    if before.pos.starts_with("名詞-")
        && before.pos != "名詞-数詞"
        && ENDINGS
            .split(' ')
            .filter_map(|entry| entry.split_once(':'))
            .any(|(kanji, said)| kanji == surface && said.split(',').any(|one| one == word.reading))
    {
        return Some("");
    }
    if inflects(before.pos) {
        if pos.starts_with("助動詞") && !listed("です だ らしい べし", &word.base) {
            return Some("");
        }
        if pos.starts_with("助詞") && listed("て で ば ちゃ じゃ たり だり", surface) && !pos.ends_with("格助詞")
        {
            return Some("");
        }
    }
    // A hyphen sets an honorific off from a name: tanaka-san, but okyakusan.
    if listed("さん 君 くん ちゃん 様 氏", surface) && before.pos == "名詞-固有名詞" {
        return Some("-");
    }
    pos.starts_with("接尾辞").then_some("")
}

fn mark(c: char) -> Option<char> {
    Some(match c {
        '。' => '.',
        '、' => ',',
        '・' => ' ',
        '「' | '」' | '『' | '』' => '"',
        _ => return None,
    })
}

/// Figures that count nothing stay as figures in Latin letters: iPhone 15, but 2台 is nidai.
fn figures(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| matches!(c, '0'..='9' | '０'..='９' | '.' | ',' | '．' | '，'))
}

fn latin(input: &str, all: &[Word]) -> Vec<Piece> {
    let mut words = all.to_vec();
    for (i, word) in words.iter_mut().enumerate() {
        let next = all.get(i + 1).map_or("", |w| w.surface.as_str());
        if figures(&word.surface) && !is_counter(next) {
            word.reading.clear();
        }
    }
    // Each group is its words, each with what stands before it inside the group.
    let mut groups: Vec<(usize, usize, Vec<&str>)> = Vec::new();
    for (i, word) in words.iter().enumerate() {
        if let Some(group) = groups.last_mut() {
            if let Some(between) = joint(&words[group.1 - 1], word) {
                group.1 = i + 1;
                group.2.push(between);
                continue;
            }
        }
        groups.push((i, i + 1, vec![""]));
    }

    let mut at = 0;
    let mut quoted = false;
    let mut open = true;
    let mut out = Vec::with_capacity(groups.len());
    for (n, (first, last, joints)) in groups.iter().enumerate() {
        let group = &words[*first..*last];
        let (start, end) = (group[0].start, group[group.len() - 1].end);
        let mut text = String::new();
        // The kana gathered since the last hyphen or word that is not kana, and where long vowels must not be made.
        let mut kana: Vec<u16> = Vec::new();
        let mut apart: HashSet<usize> = HashSet::new();
        macro_rules! flush {
            () => {
                text.push_str(&to_latin(&kana, &apart));
                kana.clear();
                apart.clear();
            };
        }
        for (word, between) in group.iter().zip(joints) {
            if !between.is_empty() {
                flush!();
                text.push_str(between);
            }
            apart.insert(kana.len());
            if word.pos.starts_with("助詞") && (word.surface == "は" || word.surface == "へ") {
                flush!();
                text.push_str(if word.surface == "は" { "wa" } else { "e" });
                continue;
            }
            let mut said = hiragana(&kana_of(word));
            if said == "こんにちは" || said == "こんばんは" {
                said.pop();
                said.push('わ');
            }
            apart.extend(word.apart.iter().map(|offset| kana.len() + offset));
            kana.extend(said.encode_utf16());
            // A verb's own final う is said apart, whether or not the vowels sound long: 食う kuu.
            if word.pos.starts_with("動詞") && word.base == word.surface && said.ends_with('う') {
                apart.insert(kana.len() - 1);
            }
        }
        flush!();
        let mut plain = String::with_capacity(text.len());
        for c in text.chars() {
            match mark(c) {
                Some(mark) => plain.push(mark),
                None => plain.push_str(&nfkc(c.encode_utf8(&mut [0; 4]))),
            }
        }
        let text = plain;

        let mut opens = one_of("\"([{“‘", &text);
        let mut closes = !text.is_empty() && text.chars().all(|c| ".,!?:;)]}”’…%".contains(c));
        // A straight quotation mark opens and closes by turns.
        if text == "\"" {
            opens = !quoted;
            closes = quoted;
            quoted = !quoted;
        }
        let gap = &input[at..start];
        let beside = sign(&group[0].surface) || n > 0 && sign(&words[groups[n - 1].1 - 1].surface);
        let space = if gap.contains(['\n', '\r', '\u{2028}', '\u{2029}']) {
            gap
        } else if open || closes || (beside && gap.is_empty()) {
            ""
        } else {
            " "
        };
        at = end;
        open = opens;
        out.push(Piece { start, end, text, space: space.into() });
    }
    out
}
