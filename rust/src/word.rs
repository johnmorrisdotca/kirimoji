/// One word of a text: `&text[word.start..word.end] == word.surface`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Word<'m> {
    /// The word as it is written in the text.
    pub surface: String,
    /// Where the word starts, in **bytes** of the text given.
    pub start: usize,
    /// Where the word ends, in bytes.
    pub end: usize,
    /// How the word is read, in katakana as kana spells it (ツヅク); empty when it cannot be told.
    pub reading: String,
    /// The dictionary form: 行っ gives 行く. The surface when the word is not in the dictionary.
    pub base: String,
    /// The part of speech, as UniDic names it: 名詞-普通名詞.
    pub pos: &'m str,
    /// False when the word is a guess from the kind of its characters.
    pub known: bool,
    /// Offsets in the reading, in characters, where two vowels are said apart and are no long vowel.
    pub(crate) apart: Vec<usize>,
    /// True for a counter whose number stands before it.
    pub(crate) counted: bool,
}
