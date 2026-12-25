//! Every way of cutting the text into words of the dictionary (and guesses for what it lacks) has a cost: that of each
//! word and of each pair of neighbours. The cheapest is found by the method of Viterbi (1967).

use crate::everyday::everyday;
use crate::kana::{all_kana, katakana};
use crate::long::join_long;
use crate::model::{Model, UnknownWord};
use crate::normalize::{compose, normalize};
use crate::numbers::read_numbers;
use crate::stems::read_stems;
use crate::unicode::{is_mark, is_pictographic};
use crate::word::Word;

/// How long a word is.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Units {
    /// The dictionary's units: 図書 and 館.
    #[default]
    Short,
    /// A prefix and the suffixes of a noun taken into it, and the nouns of one kanji that end a compound: 図書館.
    Long,
}

/// How a run of one kind of character may make a word the dictionary does not have.
struct Kind {
    name: &'static str,
    /// Look for guesses even where the dictionary has a word.
    always: bool,
    /// Offer the whole run as one word.
    run: bool,
    /// Offer words of one up to this many characters.
    up_to: usize,
}

const fn kind(name: &'static str, always: bool, run: bool, up_to: usize) -> Kind {
    Kind { name, always, run, up_to }
}
static SPACE: Kind = kind("SPACE", false, true, 0);
static KANJI: Kind = kind("KANJI", false, false, 2);
static HIRAGANA: Kind = kind("HIRAGANA", false, true, 2);
static KATAKANA: Kind = kind("KATAKANA", true, true, 2);
static NUMERIC: Kind = kind("NUMERIC", true, true, 0);
static ALPHA: Kind = kind("ALPHA", true, true, 0);
static SYMBOL: Kind = kind("SYMBOL", true, true, 0);
static DEFAULT: Kind = kind("DEFAULT", false, true, 0);

fn kind_of(code: u16) -> &'static Kind {
    match code {
        0x09..=0x0d
        | 0x20
        | 0xa0
        | 0x1680
        | 0x2000..=0x200a
        | 0x2028
        | 0x2029
        | 0x202f
        | 0x205f
        | 0x3000
        | 0xfeff => &SPACE,
        0x3041..=0x309f => &HIRAGANA,
        0x30fb => &SYMBOL,
        0x30a1..=0x30ff | 0x31f0 => &KATAKANA,
        0x4e00..=0x9fff | 0x3400..=0x4dbf | 0x3005 | 0xf900..=0xfaff => &KANJI,
        0xff10..=0xff19 => &NUMERIC,
        0xff21..=0xff3a | 0xff41..=0xff5a => &ALPHA,
        0xd7 | 0xf7 => &SYMBOL,
        // Letters with marks, as in Günter.
        0xc0..=0x24f => &ALPHA,
        0xd800..=0xdfff => &DEFAULT,
        _ => &SYMBOL,
    }
}

// Two costs of this package's own, chosen on GSD dev and the everyday test.
const NAMED_BEFORE: i64 = 4000;
const SHORT_PIECE: i64 = 5000;
// The last characters of what 中 (じゅう) is said after: 一日, 一年, 世界.
const WHOLES: &str = "日年界晩昨";
const MIDDLE: u16 = '中' as u16;
const SUN: u16 = '日' as u16;
const HONORIFICS: [&str; 10] = ["さん", "君", "くん", "ちゃん", "様", "氏", "先生", "選手", "監督", ""];
const LAST_BEFORE: u16 = '昨' as u16;

fn is_honorific(text: &[u16]) -> bool {
    !text.is_empty() && text.len() <= 3 && HONORIFICS.iter().any(|h| h.encode_utf16().eq(text.iter().copied()))
}
fn starts_honorific(c: u16) -> bool {
    HONORIFICS.iter().any(|h| h.encode_utf16().next() == Some(c))
}

/// The code point that starts at a place in UTF-16 text.
fn code_point(text: &[u16], at: usize) -> u32 {
    let first = u32::from(text[at]);
    if (0xd800..0xdc00).contains(&first) {
        if let Some(&low) = text.get(at + 1) {
            if (0xdc00..0xe000).contains(&low) {
                return 0x10000 + ((first - 0xd800) << 10) + (u32::from(low) - 0xdc00);
            }
        }
    }
    first
}

const ZWJ: u32 = 0x200d;
const KEYCAP: u32 = 0x20e3;
const VARIATION: u32 = 0xfe0f;
fn is_regional(c: u32) -> bool {
    (0x1f1e6..=0x1f1ff).contains(&c)
}
fn is_modifier(c: u32) -> bool {
    (0x1f3fb..=0x1f3ff).contains(&c)
}
fn is_tag(c: u32) -> bool {
    (0xe0020..=0xe007f).contains(&c)
}
fn pictographic(c: u32) -> bool {
    char::from_u32(c).is_some_and(is_pictographic)
}

/// The length in UTF-16 units of the emoji of several code points that starts here: a flag, a keycap, or a picture with
/// skin tones, joiners or tags.
fn emoji_at(text: &[u16], at: usize) -> Option<usize> {
    let point = |at: usize| (at < text.len()).then(|| code_point(text, at));
    let width = |c: u32| if c > 0xffff { 2 } else { 1 };
    let first = code_point(text, at);
    if is_regional(first) {
        return point(at + 2).filter(|&c| is_regional(c)).map(|_| 4);
    }
    if matches!(first, 0x23 | 0x2a | 0x30..=0x39 | 0xff03 | 0xff0a | 0xff10..=0xff19) {
        let mut end = at + 1;
        if point(end) == Some(VARIATION) {
            end += 1;
        }
        if point(end) == Some(KEYCAP) {
            return Some(end + 1 - at);
        }
        // A keycap's first characters are no pictures of their own.
    }
    if !pictographic(first) {
        return None;
    }
    let mut end = at + width(first);
    while let Some(c) = point(end).filter(|&c| c == VARIATION || is_modifier(c) || is_tag(c)) {
        end += width(c);
    }
    while point(end) == Some(ZWJ) {
        let Some(next) = point(end + 1).filter(|&c| pictographic(c)) else { break };
        end += 1 + width(next);
        while let Some(c) = point(end).filter(|&c| c == VARIATION || is_modifier(c)) {
            end += width(c);
        }
    }
    Some(end - at)
}

struct Node {
    from: u32,
    to: u32,
    /// The row of the word, or -1 for a guess.
    row: i64,
    guess: u32,
    previous: u32,
    total: i64,
    back: i32,
    /// The next node that ends where this one does.
    same_end: i32,
}

/// The byte offset of each UTF-16 unit of a text, and of its end.
pub(crate) fn byte_offsets(text: &str) -> Vec<usize> {
    let mut at = Vec::with_capacity(text.len() + 1);
    for (byte, c) in text.char_indices() {
        for _ in 0..c.len_utf16() {
            at.push(byte);
        }
    }
    at.push(text.len());
    at
}

fn wide_to_narrow(base: String, surface: &str) -> String {
    // The dictionary writes Latin letters and figures full width; a form of a word typed narrow is given narrow.
    if base.chars().next().is_some_and(|c| c as u32 > 0xff00) && surface.chars().any(|c| ('!'..='~').contains(&c)) {
        base.chars()
            .map(|c| if ('！'..='～').contains(&c) { char::from_u32(c as u32 - 0xfee0).unwrap_or(c) } else { c })
            .collect()
    } else {
        base
    }
}

pub(crate) fn split<'m>(model: &'m Model, input: &str, units: Units) -> Vec<Word<'m>> {
    if !input.chars().any(is_mark) {
        let words = short_words(model, input);
        return if units == Units::Long { join_long(input, words) } else { words };
    }
    // Split without the marks that stand apart, then give each word its place in the text as typed.
    let plain = compose(input);
    let mut words = short_words(model, &plain.text);
    if units == Units::Long {
        words = join_long(&plain.text, words);
    }
    let plain_bytes = byte_offsets(&plain.text);
    let typed_bytes = byte_offsets(input);
    let typed = |byte: usize| {
        let unit = plain_bytes.partition_point(|&b| b < byte);
        typed_bytes[plain.at[unit] as usize]
    };
    for word in &mut words {
        let (start, end) = (typed(word.start), typed(word.end));
        let surface = &input[start..end];
        if !word.known && word.base == word.surface {
            word.base = surface.into();
        }
        word.start = start;
        word.end = end;
        word.surface = surface.into();
    }
    words
}

fn short_words<'m>(model: &'m Model, input: &str) -> Vec<Word<'m>> {
    let normalized = normalize(input);
    let text = &normalized.text;
    let length = text.len();
    let trie = &model.trie;

    // A node is a word over [from, to) with the cheapest way to reach it.
    let mut nodes: Vec<Node> = Vec::with_capacity(16 * length + 64);
    nodes.push(Node { from: 0, to: 0, row: -1, guess: 0, previous: 0, total: 0, back: -1, same_end: -1 });
    let mut guesses: Vec<UnknownWord> = Vec::new();
    // The nodes that end at each offset, as linked lists.
    let mut ends = vec![-1i32; length + 1];
    ends[0] = 0;
    // A model without rules for a kind of character still gives a word for it.
    let any_guess: &[UnknownWord] = model.unknown.first().map_or(&[], |(_, list)| list);

    let proper = model.pos.iter().position(|p| p == "名詞-固有名詞");
    let is_proper = |row: i64| row >= 0 && Some(usize::from(model.kind[row as usize])) == proper;
    let in_katakana = |at: usize| {
        at > 0 && at < length && kind_of(text[at - 1]).name == "KATAKANA" && kind_of(text[at]).name == "KATAKANA"
    };

    // The offsets that stand between two Latin letters.
    let mut in_word = vec![false; length + 1];
    for at in 1..length {
        in_word[at] = kind_of(text[at - 1]).name == "ALPHA" && kind_of(text[at]).name == "ALPHA";
    }

    // The length of the emoji that starts at each offset; no word starts or ends inside one.
    let mut emoji = vec![0usize; 0];
    let mut in_emoji = vec![false; 0];
    let joining = |c: u32| c == ZWJ || c == KEYCAP || is_regional(c) || is_modifier(c) || is_tag(c);
    if char::decode_utf16(text.iter().copied()).any(|c| c.is_ok_and(|c| joining(c as u32))) {
        emoji = vec![0; length];
        in_emoji = vec![false; length + 1];
        let mut at = 0;
        while at < length {
            if let Some(size) = emoji_at(text, at) {
                emoji[at] = size;
                in_emoji[at + 1..at + size].fill(true);
                at += size;
            } else {
                at += if code_point(text, at) > 0xffff { 2 } else { 1 };
            }
        }
    }
    let emoji_starts = |at: usize| emoji.get(at).copied().unwrap_or(0);

    let next_count = model.next_count;
    let costs = &model.costs;

    // The cheapest way here depends only on the word's class as the word after, so the last answer often serves.
    let mut known: Option<(usize, usize, i64, i32)> = None;

    let mut add = |ends: &mut [i32],
                   nodes: &mut Vec<Node>,
                   boundary: usize,
                   start: usize,
                   end: usize,
                   row: i64,
                   guess: u32,
                   previous: usize,
                   next: usize,
                   cost: i32| {
        // A run of Latin letters is never cut: the dictionary has each letter as a word, so SMBC would come out as four.
        if in_word[end] && end - start < 64 {
            return;
        }
        if in_emoji.get(end).copied().unwrap_or(false) {
            return;
        }
        let mut best = i64::MAX;
        let mut best_node = -1i32;
        let honorific = starts_honorific(text[start]) && is_honorific(&text[start..end]);
        // 一日中本を is 一日中 and 本, not a person called 中本; 昨日本を is 昨日 and 本, not 昨 and 日本.
        let first = text[start];
        let inside = (first == MIDDLE || first == SUN)
            && end - start > 1
            && is_proper(row)
            && (first == MIDDLE || (start > 0 && text[start - 1] == LAST_BEFORE));
        match known {
            Some((next_seen, boundary_seen, seen, node))
                if !honorific && !inside && next == next_seen && boundary == boundary_seen =>
            {
                best = seen;
                best_node = node;
            }
            _ => {
                let mut node = ends[boundary];
                while node >= 0 {
                    let here = &nodes[node as usize];
                    let mut reached = here.total + i64::from(costs[here.previous as usize * next_count + next]);
                    // A name is likelier before さん than a word spelled the same way.
                    if honorific && is_proper(here.row) {
                        reached -= NAMED_BEFORE;
                    }
                    if inside && here.to > 0 && WHOLES.encode_utf16().any(|u| u == text[here.to as usize - 1]) {
                        reached += 2 * NAMED_BEFORE;
                    }
                    // Among equal costs the earlier node wins, so the answer does not depend on the order of the lists.
                    if reached < best || (reached == best && node < best_node) {
                        best = reached;
                        best_node = node;
                    }
                    node = here.same_end;
                }
                if !honorific && !inside {
                    known = Some((next, boundary, best, best_node));
                }
            }
        }
        // Nothing ends at the boundary: there is no way here.
        if best_node < 0 {
            return;
        }
        // A piece of one or two characters cut out of a longer run of katakana is likelier part of a word we lack.
        let piece = end - start <= 2 && (in_katakana(start) || in_katakana(end));
        nodes.push(Node {
            from: start as u32,
            to: end as u32,
            row,
            guess,
            previous: previous as u32,
            total: best + i64::from(cost) + if piece { SHORT_PIECE } else { 0 },
            back: best_node,
            same_end: ends[end],
        });
        ends[end] = nodes.len() as i32 - 1;
    };

    let mut position = 0;
    while position < length {
        // Nothing ends here: no word starts here either.
        if position > 0 && ends[position] < 0 {
            position += 1;
            continue;
        }
        let code = text[position];
        let kind = kind_of(code);
        // White space is stepped over: the word after it connects to the word before it.
        if kind.name == "SPACE" {
            let mut end = position + 1;
            while end < length && kind_of(text[end]).name == "SPACE" {
                end += 1;
            }
            ends[end] = ends[position];
            position = end;
            continue;
        }
        let boundary = position;

        let picture = emoji_starts(position);
        if picture > 0 {
            let as_kind = if code_point(text, position) > 0xffff { "DEFAULT" } else { "SYMBOL" };
            for &unknown in model.guesses(as_kind).unwrap_or(any_guess) {
                guesses.push(unknown);
                add(
                    &mut ends,
                    &mut nodes,
                    boundary,
                    position,
                    position + picture,
                    -1,
                    guesses.len() as u32 - 1,
                    unknown.previous,
                    unknown.next,
                    unknown.cost,
                );
            }
            position += 1;
            continue;
        }

        let mut found = false;
        let mut node = trie.start[usize::from(code)] as usize;
        let mut end = position + 1;
        while node != 0 {
            let first = trie.first_word[node] as usize;
            for word in first..first + usize::from(trie.word_count[node]) {
                found = true;
                add(
                    &mut ends,
                    &mut nodes,
                    boundary,
                    position,
                    end,
                    word as i64,
                    0,
                    usize::from(model.previous[word]),
                    usize::from(model.next[word]),
                    model.cost[word],
                );
            }
            if end >= length {
                break;
            }
            node = trie.child(node, text[end]);
            end += 1;
        }

        if found && !kind.always {
            position += 1;
            continue;
        }
        // A surrogate pair is one character.
        let step = if code_point(text, position) > 0xffff { 2 } else { 1 };
        let mut run_end = position + step;
        while run_end < length
            && run_end - position < 64
            && step == 1
            && emoji_starts(run_end) == 0
            && kind_of(text[run_end]).name == kind.name
        {
            run_end += 1;
        }
        let rules = model.guesses(kind.name).or_else(|| model.guesses("DEFAULT")).unwrap_or(any_guess);
        for &unknown in rules {
            guesses.push(unknown);
            let guess = guesses.len() as u32 - 1;
            let (previous, next, cost) = (unknown.previous, unknown.next, unknown.cost);
            if kind.run {
                add(&mut ends, &mut nodes, boundary, position, run_end, -1, guess, previous, next, cost);
            }
            let mut size = step;
            while size <= kind.up_to.max(step) && position + size <= run_end {
                if !(kind.run && position + size == run_end) && (!kind.run || kind.up_to > 0) {
                    add(&mut ends, &mut nodes, boundary, position, position + size, -1, guess, previous, next, cost);
                }
                size += 1;
            }
        }
        position += 1;
    }

    // The end of the text is class 0.
    let mut last = -1i32;
    let mut best = i64::MAX;
    let mut node = ends[length];
    while node >= 0 {
        let here = &nodes[node as usize];
        let reached = here.total + i64::from(costs[here.previous as usize * next_count]);
        if reached < best || (reached == best && node < last) {
            best = reached;
            last = node;
        }
        node = here.same_end;
    }

    let typed = byte_offsets(input);
    let mut words = Vec::new();
    let mut node = last;
    while node > 0 {
        let here = &nodes[node as usize];
        let start = typed[normalized.at[here.from as usize] as usize];
        let end = typed[normalized.at[here.to as usize] as usize];
        let surface = &input[start..end];
        let written = String::from_utf16_lossy(&text[here.from as usize..here.to as usize]);
        let word = if here.row < 0 {
            let pos = model.pos[guesses[here.guess as usize].kind].as_str();
            Word {
                surface: surface.into(),
                start,
                end,
                reading: if all_kana(&written) { katakana(&written) } else { String::new() },
                base: surface.into(),
                pos,
                known: false,
                apart: Vec::new(),
                counted: false,
            }
        } else {
            let row = here.row as usize;
            // The model marks with ' a vowel that does not lengthen the one before it, which few readings have.
            let mut reading = model.reading(row, &written);
            let mut apart = Vec::new();
            while let Some(at) = reading.find('\'') {
                reading.remove(at);
                apart.push(reading[..at].encode_utf16().count());
            }
            Word {
                surface: surface.into(),
                start,
                end,
                reading,
                base: wide_to_narrow(model.base(row, &written), surface),
                pos: model.pos[usize::from(model.kind[row])].as_str(),
                known: true,
                apart,
                counted: false,
            }
        };
        words.push(word);
        node = here.back;
    }
    words.reverse();
    let words = read_stems(model, input, words);
    everyday(input, read_numbers(input, words))
}
