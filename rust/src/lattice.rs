use crate::model::Model;
use crate::normalize::{compose, normalize};
use crate::split::byte_offsets;
use crate::unicode::is_mark;

/// A word of the dictionary as one place in a text could start it.
#[derive(Clone, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub struct Candidate {
    /// The word as it is written in the text.
    pub surface: String,
    /// In katakana; empty when the dictionary has none.
    pub reading: String,
    /// The word's own cost: the lower, the likelier.
    pub cost: i32,
}

pub(crate) fn words_at(model: &Model, text: &str, start: usize) -> Vec<Candidate> {
    if start >= text.len() || !text.is_char_boundary(start) {
        return Vec::new();
    }
    let typed_bytes = byte_offsets(text);
    let start_unit = typed_bytes.partition_point(|&b| b < start);
    // As split does: marks that stand apart are taken into the character before them.
    let plain = text.chars().any(is_mark).then(|| compose(text));
    let written = normalize(plain.as_ref().map_or(text, |p| &p.text));
    let from = match &plain {
        Some(plain) => plain.at.iter().position(|&a| a as usize == start_unit),
        None => Some(start_unit),
    };
    let Some(first) = from.and_then(|from| written.at.iter().position(|&a| a as usize == from)) else {
        return Vec::new();
    };
    // The byte offset in the text as typed of a place in the text the dictionary reads.
    let typed = |at: usize| {
        let before = written.at[at] as usize;
        typed_bytes[plain.as_ref().map_or(before, |p| p.at[before] as usize)]
    };
    let trie = &model.trie;
    let mut found: Vec<Candidate> = Vec::new();
    let mut node = written.text.get(first).map_or(0, |&unit| trie.start[usize::from(unit)] as usize);
    let mut end = first + 1;
    while node != 0 {
        let surface = &text[start..typed(end).max(start)];
        let spelled = String::from_utf16_lossy(&written.text[first..end]);
        let row = trie.first_word[node] as usize;
        for word in row..row + usize::from(trie.word_count[node]) {
            let reading = model.reading(word, &spelled).replace('\'', "");
            let cost = model.cost(word);
            match found.iter_mut().find(|c| c.surface == surface && c.reading == reading) {
                Some(known) => known.cost = known.cost.min(cost),
                None => found.push(Candidate { surface: surface.into(), reading, cost }),
            }
        }
        if end >= written.text.len() {
            break;
        }
        node = trie.child(node, written.text[end]);
        end += 1;
    }
    found.sort_by_key(|c| c.cost);
    found
}
