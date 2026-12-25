//! For `scripts/rust-equal.mjs`: reads texts, one a line as hexadecimal UTF-8, and writes everything the crate says of
//! each in one line, with places in UTF-16 units as the TypeScript version counts them.
//! usage: dump model.bin.gz < texts > results

use std::fmt::Write as _;
use std::io::{BufRead, Write};

use kirimoji::{parts_to_ruby_html, Model, Script, Units};

fn unhex(line: &str) -> String {
    let bytes: Vec<u8> =
        (0..line.len() / 2).filter_map(|i| u8::from_str_radix(&line[2 * i..2 * i + 2], 16).ok()).collect();
    String::from_utf8(bytes).expect("the texts are UTF-8")
}

/// The UTF-16 offset of every byte that starts a character, and of the end.
fn units(text: &str) -> Vec<usize> {
    let mut out = vec![0; text.len() + 1];
    let mut unit = 0;
    for (byte, c) in text.char_indices() {
        out[byte] = unit;
        unit += c.len_utf16();
    }
    out[text.len()] = unit;
    out
}

fn main() {
    let path = std::env::args().nth(1).expect("the path of a model");
    let model = Model::open(path).expect("a model");
    let out = std::io::stdout();
    let mut out = std::io::BufWriter::new(out.lock());
    for line in std::io::stdin().lock().lines() {
        let text = unhex(&line.expect("a line"));
        let at = units(&text);
        let mut said = String::new();
        for units_of in [Units::Short, Units::Long] {
            let words = model.split_with(&text, units_of);
            for w in &words {
                let _ = write!(
                    said,
                    "{}|{}|{}|{}|{}|{}|{}\u{1f}",
                    w.surface, at[w.start], at[w.end], w.reading, w.base, w.pos, w.known
                );
            }
            said.push('\u{1e}');
            for script in [Script::Hiragana, Script::Katakana, Script::Latin] {
                said.push_str(&kirimoji::read_words(&text, &words, script).expect("its own words"));
                said.push('\u{1e}');
            }
            for p in kirimoji::readings_of_words(&text, &words, Script::Latin).expect("its own words") {
                let _ = write!(said, "{}|{}|{}|{}\u{1f}", at[p.start], at[p.end], p.text, p.space);
            }
            said.push('\u{1e}');
            let parts = kirimoji::furigana_of_words(&text, &words).expect("its own words");
            for p in &parts {
                let _ = write!(
                    said,
                    "{}|{}|{}|{}\u{1f}",
                    p.text,
                    at[p.start],
                    at[p.end],
                    p.reading.as_deref().unwrap_or("")
                );
            }
            said.push('\u{1e}');
            said.push_str(&parts_to_ruby_html(&parts));
            said.push('\u{1e}');
        }
        // What the dictionary has at some places, the same ones on both sides.
        for (byte, _) in text.char_indices().step_by(5).take(4) {
            for c in model.words_at(&text, byte) {
                let _ = write!(said, "{}|{}|{}\u{1f}", c.surface, c.reading, c.cost);
            }
            said.push('\u{1e}');
        }
        writeln!(out, "{}", said.replace('\\', "\\\\").replace('\n', "\\n").replace('\r', "\\r")).expect("write");
    }
}
