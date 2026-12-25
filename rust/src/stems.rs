//! A small model has some forms of a verb and lacks others: 掃く and not 掃い. The kanji reads the same in them all, so
//! the reading of one that is kept serves for the one that is missing.

use crate::kana::katakana;
use crate::model::Model;
use crate::unicode::is_han;
use crate::word::Word;

// The kana an ending may start with, by the row its verb or adjective is of.
const ROWS: [&str; 10] = [
    "かきくけこい",
    "がぎぐげごい",
    "さしすせそ",
    "たちつてとっ",
    "なにぬねのん",
    "ばびぶべぼん",
    "まみむめもん",
    "らりるれろっ",
    "わいうえおっ",
    "いくかけ",
];

fn is_kana_of_ending(unit: u16) -> bool {
    (0x3041..=0x3096).contains(&unit)
}

struct Search<'a> {
    model: &'a Model,
    character: char,
    /// The kana that follow the kanji.
    after: Vec<u16>,
    ending: Vec<u16>,
    reading: String,
    best: usize,
    cheapest: i32,
}

impl Search<'_> {
    fn visit(&mut self, node: usize, depth: u32) {
        let trie = &self.model.trie;
        let first = trie.first_word[node] as usize;
        for word in first..first + usize::from(trie.word_count[node]) {
            let pos = &self.model.pos[usize::from(self.model.kind[word])];
            if self.ending.is_empty() || !(pos.starts_with("動詞") || pos.starts_with("形容詞")) {
                continue;
            }
            let shared = self.ending.iter().zip(&self.after).take_while(|(a, b)| a == b).count();
            let same_row = ROWS.iter().any(|row| {
                row.encode_utf16().any(|u| u == self.ending[0]) && row.encode_utf16().any(|u| u == self.after[0])
            });
            let score = 2 * shared + usize::from(same_row);
            let cost = self.model.cost[word];
            if score == 0 || score < self.best || (score == self.best && cost >= self.cheapest) {
                continue;
            }
            let ending = String::from_utf16_lossy(&self.ending);
            let mut surface = String::from(self.character);
            surface.push_str(&ending);
            let said = self.model.reading(word, &surface).replace('\'', "");
            let written = katakana(&ending);
            let Some(stem) = said.strip_suffix(&written) else { continue };
            self.reading = stem.into();
            self.best = score;
            self.cheapest = cost;
        }
        let child = trie.first_child[node] as usize;
        // Two tables are read at the same place.
        #[allow(clippy::needless_range_loop)]
        for next in child..child + usize::from(trie.child_count[node]) {
            let unit = trie.code[next];
            // No word is this long; a model that says so is not followed to the end of it.
            if is_kana_of_ending(unit) && depth < 256 {
                self.ending.push(unit);
                self.visit(next, depth + 1);
                self.ending.pop();
            }
        }
    }
}

/// How the kanji is read in the verb or adjective of the model whose ending is nearest to what follows it.
fn stem(model: &Model, character: char, after: Vec<u16>) -> String {
    let mut units = [0; 2];
    let root = model.trie.start[usize::from(character.encode_utf16(&mut units)[0])] as usize;
    let mut search =
        Search { model, character, after, ending: Vec::new(), reading: String::new(), best: 0, cheapest: 0 };
    if root != 0 {
        search.visit(root, 0);
    }
    search.reading
}

/// Reads a lone kanji that the model lacks where kana of its ending follow it.
pub(crate) fn read_stems<'m>(model: &Model, input: &str, mut words: Vec<Word<'m>>) -> Vec<Word<'m>> {
    for word in &mut words {
        if word.known || !word.reading.is_empty() {
            continue;
        }
        let mut chars = word.surface.chars();
        let (Some(character), None) = (chars.next(), chars.next()) else { continue };
        if !is_han(character) {
            continue;
        }
        let after: Vec<u16> = input[word.end..].encode_utf16().take(8).take_while(|&u| is_kana_of_ending(u)).collect();
        if !after.is_empty() {
            word.reading = stem(model, character, after);
        }
    }
    words
}
