//! Kirimoji 切り文字 splits Japanese text into words, with the reading, dictionary form and part of speech of each,
//! and gives furigana and readings in kana or Latin letters.
//!
//! ```
//! # #[cfg(feature = "model")]
//! # {
//! let words = kirimoji::split("東京に行った。");
//! let surfaces: Vec<&str> = words.iter().map(|word| word.surface.as_str()).collect();
//! assert_eq!(surfaces, ["東京", "に", "行っ", "た", "。"]);
//! assert_eq!(words[2].reading, "イッ");
//! assert_eq!(words[2].base, "行く");
//! assert_eq!(kirimoji::read("東京へ行きました。"), "とうきょうへいきました。");
//! # }
//! ```
//!
//! **Offsets are in bytes** of the text given, so `&text[word.start..word.end]` is the word. The JavaScript version
//! counts UTF-16 units and the Python version code points.
//!
//! The dictionary comes from UniDic-mecab 2.1.2, under its BSD licence: a program that carries a model has to carry
//! `NOTICE.md`.

mod checksum;
mod error;
mod everyday;
mod furigana;
mod inflate;
mod json;
mod kana;
mod latin;
mod lattice;
mod long;
mod model;
mod normalize;
mod numbers;
mod pos;
mod read;
mod split;
mod stems;
#[rustfmt::skip]
mod tables;
mod unicode;
mod word;

pub use error::{Error, ErrorKind};
pub use furigana::{parts_to_ruby_html, Part};
pub use lattice::Candidate;
pub use model::Model;
pub use pos::pos_name;
pub use read::{Piece, Script};
pub use split::Units;
pub use word::Word;

impl Model {
    /// Splits a text into words. White space is between words and is not returned.
    pub fn split<'m>(&'m self, text: &str) -> Vec<Word<'m>> {
        split::split(self, text, Units::Short)
    }

    /// Splits with short or long words.
    pub fn split_with<'m>(&'m self, text: &str, units: Units) -> Vec<Word<'m>> {
        split::split(self, text, units)
    }

    /// The reading of a whole text in hiragana.
    pub fn read(&self, text: &str) -> String {
        self.read_with(text, Units::Short, Script::Hiragana)
    }

    /// The reading of a whole text. In hiragana and katakana the white space of the text is kept; in Latin letters
    /// words are spaced.
    pub fn read_with(&self, text: &str, units: Units, script: Script) -> String {
        joined(text, &read::pieces(text, &self.split_with(text, units), script))
    }

    /// The reading of a whole text as pieces that keep their place in it.
    pub fn readings(&self, text: &str, units: Units, script: Script) -> Vec<Piece> {
        read::pieces(text, &self.split_with(text, units), script)
    }

    /// The text in stretches, with the kana to set over those that need any.
    pub fn furigana(&self, text: &str) -> Vec<Part> {
        self.furigana_with(text, Units::Short)
    }

    /// [`Model::furigana`] with short or long words.
    pub fn furigana_with(&self, text: &str, units: Units) -> Vec<Part> {
        furigana::parts(text, &self.split_with(text, units))
    }

    /// The text as HTML with `<ruby>`; text and readings are escaped.
    pub fn ruby_html(&self, text: &str) -> String {
        parts_to_ruby_html(&self.furigana(text))
    }

    /// The dictionary words that start at one byte of a text, cheapest first: what `split` chooses among. Empty when
    /// no word starts there.
    pub fn words_at(&self, text: &str, start: usize) -> Vec<Candidate> {
        lattice::words_at(self, text, start)
    }
}

fn joined(text: &str, pieces: &[Piece]) -> String {
    let mut out = String::with_capacity(text.len());
    for piece in pieces {
        out.push_str(&piece.space);
        out.push_str(&piece.text);
    }
    out.push_str(&text[pieces.last().map_or(0, |p| p.end)..]);
    out
}

/// Words given back to a function have to be those of the same text.
fn check(text: &str, words: &[Word]) -> Result<(), Error> {
    let mut end = 0;
    for word in words {
        if word.start < end {
            let message = format!("the words are not in order: \"{}\" at {}", word.surface, word.start);
            return Err(Error::new(ErrorKind::BadArgument, message));
        }
        end = word.end;
        if text.get(word.start..word.end) != Some(word.surface.as_str()) {
            let message = format!("these words are not of this text: \"{}\" is not at {}", word.surface, word.start);
            return Err(Error::new(ErrorKind::BadArgument, message));
        }
    }
    Ok(())
}

/// The reading of a text whose words `split` already gave.
pub fn read_words(text: &str, words: &[Word], script: Script) -> Result<String, Error> {
    check(text, words)?;
    Ok(joined(text, &read::pieces(text, words, script)))
}

/// The readings, piece by piece, of a text whose words `split` already gave.
pub fn readings_of_words(text: &str, words: &[Word], script: Script) -> Result<Vec<Piece>, Error> {
    check(text, words)?;
    Ok(read::pieces(text, words, script))
}

/// The furigana of a text whose words `split` already gave.
pub fn furigana_of_words(text: &str, words: &[Word]) -> Result<Vec<Part>, Error> {
    check(text, words)?;
    Ok(furigana::parts(text, words))
}

#[cfg(feature = "model")]
mod bundled {
    use std::sync::OnceLock;

    use super::{Model, Word};

    fn open(cell: &'static OnceLock<Model>, data: &[u8]) -> &'static Model {
        // The file is part of the program and a test reads it, so it cannot be refused here.
        cell.get_or_init(|| Model::from_bytes(data).expect("the model inside this program"))
    }

    impl Model {
        /// The model inside the program, about 1.5 MB, read at the first call.
        pub fn bundled() -> &'static Model {
            static MODEL: OnceLock<Model> = OnceLock::new();
            open(&MODEL, include_bytes!("../models/m.bin.gz"))
        }

        /// The model of about 1 MB.
        #[cfg(feature = "model-m1")]
        pub fn bundled_m1() -> &'static Model {
            static MODEL: OnceLock<Model> = OnceLock::new();
            open(&MODEL, include_bytes!("../models/m1.bin.gz"))
        }

        /// The model of about 200 kB, less accurate.
        #[cfg(feature = "model-s")]
        pub fn bundled_s() -> &'static Model {
            static MODEL: OnceLock<Model> = OnceLock::new();
            open(&MODEL, include_bytes!("../models/s.bin.gz"))
        }
    }

    /// Splits a text into words with the model inside the program.
    pub fn split(text: &str) -> Vec<Word<'static>> {
        Model::bundled().split(text)
    }

    /// The reading of a text in hiragana.
    pub fn read(text: &str) -> String {
        Model::bundled().read(text)
    }

    /// The text in stretches with their furigana.
    pub fn furigana(text: &str) -> Vec<super::Part> {
        Model::bundled().furigana(text)
    }

    /// The text as HTML with `<ruby>`.
    pub fn ruby_html(text: &str) -> String {
        Model::bundled().ruby_html(text)
    }
}
#[cfg(feature = "model")]
pub use bundled::{furigana, read, ruby_html, split};
