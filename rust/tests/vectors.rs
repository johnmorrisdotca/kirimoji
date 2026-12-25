//! Against the TypeScript version, where `KIRIMOJI_VECTORS` names a file made by
//! `node scripts/native-vectors.mjs bytes <file>`.

#![cfg(feature = "model")]

use std::fmt::Write as _;

use kirimoji::{Model, Script, Units};

fn said_of(text: &str) -> String {
    let model = Model::bundled();
    let mut said = String::new();
    for units in [Units::Short, Units::Long] {
        for w in model.split_with(text, units) {
            let _ = write!(
                said,
                "{}|{}|{}|{}|{}|{}|{}\u{1f}",
                w.surface, w.start, w.end, w.reading, w.base, w.pos, w.known
            );
        }
        said.push('\u{1e}');
        for script in [Script::Hiragana, Script::Katakana, Script::Latin] {
            said.push_str(&model.read_with(text, units, script));
            said.push('\u{1e}');
        }
        let parts = model.furigana_with(text, units);
        for p in &parts {
            let _ = write!(said, "{}|{}|{}|{}\u{1f}", p.text, p.start, p.end, p.reading.as_deref().unwrap_or(""));
        }
        said.push('\u{1e}');
        said.push_str(&kirimoji::parts_to_ruby_html(&parts));
        said.push('\u{1e}');
    }
    said
}

fn unhex(hex: &str) -> String {
    let bytes: Vec<u8> =
        (0..hex.len() / 2).map(|i| u8::from_str_radix(&hex[2 * i..2 * i + 2], 16).expect("hex")).collect();
    String::from_utf8(bytes).expect("UTF-8")
}

#[test]
fn as_typescript() {
    let Ok(path) = std::env::var("KIRIMOJI_VECTORS") else { return };
    let lines = std::fs::read_to_string(path).expect("the file of results");
    let mut count = 0;
    for line in lines.lines() {
        let (text, expected) = line.split_once('\t').expect("two fields");
        let text = unhex(text);
        assert_eq!(said_of(&text), unhex(expected), "{text:?}");
        count += 1;
    }
    assert!(count > 3000);
}

/// The licence of the dictionary travels with the model, and the copies are the repository's own.
#[test]
fn notices_are_the_repository_s() {
    let here = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    for name in ["NOTICE.md", "LICENSE"] {
        // In the packed crate there is no folder above to compare with.
        let Ok(original) = std::fs::read(here.join("..").join(name)) else { continue };
        for folder in [".", "../python", "../cpp"] {
            let Ok(copy) = std::fs::read(here.join(folder).join(name)) else { continue };
            assert_eq!(copy, original, "{folder}/{name}");
        }
    }
}
