//! Which kana belong over which part of each word.

use std::collections::HashSet;

use crate::kana::{hiragana, is_kana};
use crate::long::listed;
use crate::numbers::is_number;
use crate::unicode::{is_mark, nfkc};
use crate::word::Word;

/// A stretch of the text, with the kana to set over it when it needs any. `&text[part.start..part.end] == part.text`.
#[derive(Clone, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub struct Part {
    /// The stretch of the text.
    pub text: String,
    /// In bytes of the text.
    pub start: usize,
    /// In bytes of the text.
    pub end: usize,
    /// In hiragana. `None` over kana, Latin letters, marks, and kanji whose reading is not known.
    pub reading: Option<String>,
}

/// What furigana is set over: kanji, the marks that stand for one, and the small ヶ read か.
fn is_kanji(c: char) -> bool {
    matches!(c, '一'..='鿿' | '㐀'..='䶿' | '豈'..='﫿' | '々' | '〆' | 'ヶ' | 'ヵ' | '\u{20000}'..='\u{3ffff}')
}

struct Parts<'a> {
    input: &'a str,
    parts: Vec<Part>,
}

impl Parts<'_> {
    fn plain(&mut self, start: usize, end: usize) {
        if end <= start {
            return;
        }
        if let Some(last) = self.parts.last_mut() {
            if last.reading.is_none() && last.end == start {
                last.text.push_str(&self.input[last.end..end]);
                last.end = end;
                return;
            }
        }
        self.parts.push(Part { text: self.input[start..end].into(), start, end, reading: None });
    }
}

struct Unit {
    start: usize,
    end: usize,
    reading: String,
    number: bool,
}

/// The words, with a number and its counter taken together where their reading cannot be shared out between them.
fn units(words: &[Word]) -> Vec<Unit> {
    let mut out: Vec<Unit> = Vec::with_capacity(words.len());
    for word in words {
        let (surface, reading) = (word.surface.as_str(), word.reading.as_str());
        let tied = (listed("日 日間", surface) && listed("チ カ カカン イ", reading))
            || (surface == "年" && reading == "シ")
            || (surface == "人" && reading == "リ")
            || (listed("歳 才", surface) && reading == "チ");
        let mut unit = Unit { start: word.start, end: word.end, reading: reading.into(), number: is_number(surface) };
        if tied {
            while out.last().is_some_and(|last| last.number && last.end == unit.start) {
                let Some(last) = out.pop() else { break };
                unit.start = last.start;
                unit.reading.insert_str(0, &last.reading);
            }
        }
        out.push(unit);
    }
    out
}

/// Kana as they are compared with a reading.
fn written(kana: &str) -> Vec<char> {
    let plain = nfkc(kana);
    let plain: String = if plain.encode_utf16().count() > 1 {
        plain.chars().filter(|&c| !is_mark(c)).collect()
    } else {
        plain.into_owned()
    };
    hiragana(&plain).chars().collect()
}

struct Run {
    from: usize,
    to: usize,
    kana: Vec<char>,
}

struct Fit<'a> {
    runs: &'a [Run],
    reading: &'a [char],
    /// Every way the written kana fit the reading, up to two: a second one means the split is not certain.
    ways: Vec<Vec<(usize, usize)>>,
    taken: Vec<(usize, usize)>,
    /// Where nothing fits from: without this, a reading that does not fit is tried in every way there is.
    dead: HashSet<usize>,
}

fn same(written: &[char], reading: &[char], at: usize) -> bool {
    at + written.len() <= reading.len()
        && written.iter().zip(&reading[at..]).all(|(&c, &r)| c == r || c == 'ー' || r == 'ー')
}

impl Fit<'_> {
    fn place(&mut self, run: usize, at: usize) {
        if self.ways.len() > 1 {
            return;
        }
        let runs = self.runs;
        let Some(here) = runs.get(run) else {
            if at == self.reading.len() {
                self.ways.push(self.taken.clone());
            }
            return;
        };
        if !here.kana.is_empty() {
            if same(&here.kana, self.reading, at) {
                self.taken.push((0, 0));
                self.place(run + 1, at + here.kana.len());
                self.taken.pop();
            }
            return;
        }
        let state = run * (self.reading.len() + 1) + at;
        if self.dead.contains(&state) {
            return;
        }
        let found = self.ways.len();
        for end in at + 1..=self.reading.len() {
            if self.ways.len() > 1 {
                break;
            }
            self.taken.push((at, end));
            self.place(run + 1, end);
            self.taken.pop();
        }
        if self.ways.len() == found {
            self.dead.insert(state);
        }
    }
}

/// No word has this many turns from kanji to kana; past it the reading goes over the whole word.
const MOST_RUNS: usize = 2000;

/// Stretches `(from, to, reading)` of one word, in bytes; the reading is empty over the kana it is written with.
fn align(surface: &str, reading: &[char]) -> Vec<(usize, usize, String)> {
    let mut runs: Vec<Run> = Vec::new();
    for (i, c) in surface.char_indices() {
        // A mark belongs to what it stands on.
        let added = !runs.is_empty() && (is_mark(c) || c == 'ﾞ' || c == 'ﾟ');
        let one = &surface[i..i + c.len_utf8()];
        let is_written =
            if added { runs.last().is_some_and(|last| !last.kana.is_empty()) } else { !is_kanji(c) && is_kana(one) };
        match runs.last_mut() {
            Some(last) if last.kana.is_empty() != is_written => {
                last.to = i + c.len_utf8();
                // A voicing mark changes the kana before it, so the run is read again.
                if is_written {
                    if added {
                        last.kana = written(&surface[last.from..last.to]);
                    } else {
                        last.kana.extend(written(one));
                    }
                }
            }
            _ => runs.push(Run {
                from: i,
                to: i + c.len_utf8(),
                kana: if is_written { written(one) } else { Vec::new() },
            }),
        }
    }
    let text = |from: usize, to: usize| reading[from..to].iter().collect::<String>();

    if runs.len() <= MOST_RUNS {
        let mut fit = Fit { runs: &runs, reading, ways: Vec::new(), taken: Vec::new(), dead: HashSet::new() };
        fit.place(0, 0);
        if let [way] = fit.ways.as_slice() {
            return runs.iter().zip(way).map(|(run, &(from, to))| (run.from, run.to, text(from, to))).collect();
        }
    }

    // Not certain: take off the kana at both ends that match, and set the rest of the reading over the rest.
    let (mut first, mut last) = (0, runs.len());
    let (mut head, mut tail) = (0, reading.len());
    if let Some(before) = runs.first() {
        if !before.kana.is_empty() && same(&before.kana, reading, 0) {
            first = 1;
            head = before.kana.len();
        }
    }
    if let Some(after) = runs.last() {
        if !after.kana.is_empty()
            && last > first
            && after.kana.len() <= reading.len()
            && same(&after.kana, reading, reading.len() - after.kana.len())
        {
            last -= 1;
            tail -= after.kana.len();
        }
    }
    if first >= last || head >= tail {
        return vec![(0, surface.len(), text(0, reading.len()))];
    }
    let from = runs[first].from;
    let to = runs[last - 1].to;
    let mut out = vec![(from, to, text(head, tail))];
    if from > 0 {
        out.insert(0, (0, from, String::new()));
    }
    if to < surface.len() {
        out.push((to, surface.len(), String::new()));
    }
    out
}

pub(crate) fn parts(input: &str, words: &[Word]) -> Vec<Part> {
    let mut parts = Parts { input, parts: Vec::new() };
    let mut at = 0;
    for unit in units(words) {
        parts.plain(at, unit.start);
        at = unit.end;
        let surface = &input[unit.start..unit.end];
        if unit.reading.is_empty() || !surface.chars().any(is_kanji) {
            parts.plain(unit.start, unit.end);
            continue;
        }
        let reading: Vec<char> = hiragana(&unit.reading).chars().collect();
        for (from, to, reading) in align(surface, &reading) {
            let (start, end) = (unit.start + from, unit.start + to);
            if reading.is_empty() {
                parts.plain(start, end);
            } else {
                parts.parts.push(Part { text: input[start..end].into(), start, end, reading: Some(reading) });
            }
        }
    }
    parts.plain(at, input.len());
    parts.parts
}

fn escape(text: &str, out: &mut String) {
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(c),
        }
    }
}

/// The parts as HTML with `<ruby>`, with `<rp>` for a browser that cannot set it. Text and readings are escaped, so
/// markup in the input is shown and never run.
pub fn parts_to_ruby_html(parts: &[Part]) -> String {
    let mut out = String::new();
    for part in parts {
        match &part.reading {
            Some(reading) => {
                out.push_str("<ruby>");
                escape(&part.text, &mut out);
                out.push_str("<rp>(</rp><rt>");
                escape(reading, &mut out);
                out.push_str("</rt><rp>)</rp></ruby>");
            }
            None => escape(&part.text, &mut out),
        }
    }
    out
}
