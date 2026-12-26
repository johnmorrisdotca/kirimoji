//! Very long texts are gone through once: a step that took the square of the length would not end here.

#![cfg(feature = "model")]

use kirimoji::{Model, Units};

#[test]
fn a_long_plain_text() {
    let text = "これはてすとです。".repeat(100_000);
    let parts = Model::bundled().furigana(&text);
    assert_eq!(parts.len(), 1);
    assert_eq!(parts[0].text, text);
}

#[test]
fn a_long_number() {
    for digit in ["1", "一"] {
        let text = digit.repeat(500_000);
        let words = Model::bundled().split(&text);
        assert_eq!(words.len(), 1, "{digit}");
        assert_eq!(words[0].surface, text);
        assert_eq!(words[0].base, text);
    }
}

#[test]
fn a_long_list_of_numbers() {
    let text = "一九九五年".repeat(40_000);
    let words = Model::bundled().split_with(&text, Units::Short);
    assert_eq!(words.len(), 80_000);
    assert_eq!((words[0].surface.as_str(), words[0].reading.as_str()), ("一九九五", "センキュウヒャクキュウジュウゴ"));
    assert_eq!(Model::bundled().split(&"一、二".repeat(40_000)).len(), 120_000);
}

#[test]
fn circles_and_cuts_among_many_numbers() {
    let words = Model::bundled().split("二〇二六年の二○二六年と一、二の三本");
    let surfaces: Vec<&str> = words.iter().map(|word| word.surface.as_str()).collect();
    assert_eq!(surfaces[..6], ["二〇二六", "年", "の", "二○二六", "年", "と"]);
    assert_eq!(words[0].reading, words[3].reading);
    assert_eq!(words[3].base, "二○二六");
}

#[test]
fn zero_bytes_and_marks_without_end() {
    let model = Model::bundled();
    for text in
        ["\0\0\0".to_string(), format!("あ{}", "\u{301}".repeat(100_000)), format!("食べ{}", "ﾞ".repeat(100_000))]
    {
        for word in model.split(&text) {
            assert_eq!(&text[word.start..word.end], word.surface);
        }
        let _ = model.ruby_html(&text);
        let _ = model.words_at(&text, 0);
    }
}
