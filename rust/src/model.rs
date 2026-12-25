//! The model file: the same one, byte for byte, as the TypeScript version reads.

use std::path::Path;

use crate::checksum::checksum;
use crate::error::{Error, ErrorKind};
use crate::inflate::gunzip;
use crate::json::{self, Json};
use crate::kana::katakana;

const COST_STEP: i32 = 64;
const FORMAT: f64 = 2.0;
const SECTION_COUNT: usize = 13;

#[derive(Clone, Copy)]
pub(crate) struct UnknownWord {
    pub previous: usize,
    pub next: usize,
    pub cost: i32,
    pub kind: usize,
}

/// A trie in flat arrays. The children of a node are next to each other and in the order of their characters.
pub(crate) struct Trie {
    pub code: Vec<u16>,
    pub first_child: Vec<u32>,
    pub child_count: Vec<u16>,
    /// The first row of the word that ends at this node, and how many rows it has.
    pub first_word: Vec<u32>,
    pub word_count: Vec<u8>,
    /// The node for each first character, or 0.
    pub start: Vec<u32>,
}

impl Trie {
    /// The child of a node for one UTF-16 unit, or 0.
    pub(crate) fn child(&self, node: usize, unit: u16) -> usize {
        let first = self.first_child[node] as usize;
        let children = &self.code[first..first + usize::from(self.child_count[node])];
        children.binary_search(&unit).map_or(0, |at| first + at)
    }
}

/// Texts kept one after another.
#[derive(Default)]
struct Pool {
    text: String,
    ends: Vec<u32>,
}

impl Pool {
    fn new(joined: &str) -> Self {
        let mut pool = Self::default();
        for one in joined.split('\n') {
            pool.text.push_str(one);
            pool.ends.push(pool.text.len() as u32);
        }
        pool
    }
    fn get(&self, at: usize) -> &str {
        let start = if at == 0 { 0 } else { self.ends[at - 1] as usize };
        &self.text[start..self.ends[at] as usize]
    }
}

/// The dictionary and the connection costs, ready to split with.
///
/// ```
/// # #[cfg(feature = "model")]
/// # {
/// let model = kirimoji::Model::bundled();
/// assert!(model.words() > 100_000);
/// # }
/// ```
pub struct Model {
    words: usize,
    /// `costs[previous * next_count + next]`: the cost of one class of word after another.
    pub(crate) costs: Vec<i32>,
    pub(crate) next_count: usize,
    pub(crate) pos: Vec<String>,
    /// By the name of the kind of character, in the order of the file.
    pub(crate) unknown: Vec<(String, Vec<UnknownWord>)>,
    pub(crate) previous: Vec<u16>,
    pub(crate) next: Vec<u16>,
    pub(crate) cost: Vec<i32>,
    pub(crate) kind: Vec<u8>,
    pub(crate) trie: Trie,
    reading_kind: Vec<u8>,
    reading_at: Vec<u32>,
    readings: Pool,
    base_kind: Vec<u8>,
    base_at: Vec<u32>,
    base_cut: Vec<u8>,
    bases: Pool,
}

impl std::fmt::Debug for Model {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Model").field("words", &self.words).finish_non_exhaustive()
    }
}

fn damaged() -> Error {
    Error::new(ErrorKind::ModelDamaged, "the model file does not fit together: get it again")
}

/// The low bytes of all the numbers come first, then the high ones.
fn joined(bytes: &[u8]) -> impl Iterator<Item = i16> + '_ {
    let count = bytes.len() / 2;
    (0..count).map(move |i| i16::from_le_bytes([bytes[i], bytes[count + i]]))
}

impl Model {
    /// How many rows the word list has.
    pub fn words(&self) -> usize {
        self.words
    }

    /// Reads a model file: a `.bin` file, or a `.bin.gz` file as the TypeScript package's models are.
    pub fn from_bytes(data: &[u8]) -> Result<Self, Error> {
        if data.starts_with(&[0x1f, 0x8b]) {
            let bytes = gunzip(data)
                .ok_or_else(|| Error::new(ErrorKind::ModelCutShort, "the model's gzip data is cut short or damaged"))?;
            Self::parse(&bytes)
        } else {
            Self::parse(data)
        }
    }

    /// Reads a model file from disk.
    pub fn open(path: impl AsRef<Path>) -> Result<Self, Error> {
        let data = std::fs::read(path.as_ref())
            .map_err(|e| Error::new(ErrorKind::Io, format!("{}: {e}", path.as_ref().display())))?;
        Self::from_bytes(&data)
    }

    fn parse(bytes: &[u8]) -> Result<Self, Error> {
        let other = || Error::new(ErrorKind::NotAModel, "not a model file this version reads");
        let cut = || Error::new(ErrorKind::ModelCutShort, "the model file is cut short or has been added to");
        if bytes.len() < 5 || bytes[4] != b'{' {
            return Err(other());
        }
        let length = u32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]) as usize;
        if length > bytes.len() - 4 {
            return Err(cut());
        }
        let header = std::str::from_utf8(&bytes[4..4 + length]).ok().and_then(json::parse).ok_or_else(other)?;
        let format = header.get("format").and_then(Json::number).ok_or_else(other)?;
        if format > FORMAT {
            return Err(Error::new(ErrorKind::ModelNewer, "this model was made by a newer version: update the crate"));
        }
        let sizes = header.get("sections").and_then(Json::array).ok_or_else(other)?;
        if format != FORMAT || sizes.len() != SECTION_COUNT {
            return Err(other());
        }
        let sizes: Vec<usize> = sizes.iter().map(|s| s.index().ok_or_else(other)).collect::<Result<_, _>>()?;
        // After the sections come four bytes: the sum of everything before them.
        let end = sizes.iter().try_fold(4 + length, |sum, &one| sum.checked_add(one)).ok_or_else(cut)?;
        if end.checked_add(4) != Some(bytes.len()) {
            return Err(cut());
        }
        let tail = &bytes[end..];
        if checksum(&bytes[..end]) != u32::from_le_bytes([tail[0], tail[1], tail[2], tail[3]]) {
            return Err(Error::new(
                ErrorKind::ModelDamaged,
                "the model file has changed since it was made: get it again",
            ));
        }
        let mut at = 4 + length;
        let mut sections = [&bytes[0..0]; SECTION_COUNT];
        for (section, &size) in sections.iter_mut().zip(&sizes) {
            *section = &bytes[at..at + size];
            at += size;
        }
        Self::build(&header, sections).ok_or_else(damaged)
    }

    /// `None` where the parts do not fit together: every place that is later used as an index is looked at here.
    fn build(header: &Json, sections: [&[u8]; SECTION_COUNT]) -> Option<Self> {
        let [matrix, shared, added, surface_bytes, previous_bytes, next_bytes, cost_bytes, kind, reading_kind, reading_bytes, base_kind, base_cut, base_bytes] =
            sections;
        let words = header.get("words")?.index()?;
        let next_count = header.get("nextCount")?.index()?;
        let pos: Vec<String> =
            header.get("pos")?.array()?.iter().map(|p| p.string().map(String::from)).collect::<Option<_>>()?;
        let rows = shared.len();
        if rows != words
            || added.len() != rows
            || previous_bytes.len() != 2 * words
            || next_bytes.len() != 2 * words
            || cost_bytes.len() != 2 * words
            || kind.len() != words
            || reading_kind.len() != words
            || base_kind.len() != words
        {
            return None;
        }
        let costs: Vec<i32> = joined(matrix).map(|c| i32::from(c) * COST_STEP).collect();
        let previous: Vec<u16> = joined(previous_bytes).map(|c| c as u16).collect();
        let next: Vec<u16> = joined(next_bytes).map(|c| c as u16).collect();
        let cost: Vec<i32> = joined(cost_bytes).map(|c| i32::from(c) * COST_STEP).collect();
        if kind.iter().any(|&k| usize::from(k) >= pos.len()) {
            return None;
        }

        let mut unknown: Vec<(String, Vec<UnknownWord>)> = Vec::new();
        for entry in header.get("unknown")?.array()? {
            let [category, previous, next, cost, kind] = entry.array()? else { return None };
            let word = UnknownWord {
                previous: previous.index()?,
                next: next.index()?,
                cost: (cost.number()?.clamp(-1e6, 1e6) as i32) * COST_STEP,
                kind: kind.index()?,
            };
            if word.kind >= pos.len() {
                return None;
            }
            let category = category.string()?;
            match unknown.iter_mut().find(|(name, _)| name == category) {
                Some((_, list)) => list.push(word),
                None => unknown.push((category.into(), vec![word])),
            }
        }
        // Any class before any other has to be in the table of costs; class 0 is the start and the end.
        let before =
            previous.iter().map(|&c| usize::from(c)).chain(unknown.iter().flat_map(|u| u.1.iter().map(|w| w.previous)));
        let after = next.iter().map(|&c| usize::from(c)).chain(unknown.iter().flat_map(|u| u.1.iter().map(|w| w.next)));
        let top_before = before.max().unwrap_or(0);
        let top_after = after.max().unwrap_or(0);
        if top_after >= next_count.max(1) || top_before.checked_mul(next_count)?.checked_add(top_after)? >= costs.len()
        {
            return None;
        }

        let readings = Pool::new(std::str::from_utf8(reading_bytes).ok()?);
        let bases = Pool::new(std::str::from_utf8(base_bytes).ok()?);
        let mut reading_at = vec![0u32; words];
        let mut base_at = vec![0u32; words];
        let (mut r, mut b) = (0u32, 0u32);
        for i in 0..words {
            if reading_kind[i] == 2 {
                reading_at[i] = r;
                r += 1;
            }
            if base_kind[i] == 1 {
                base_at[i] = b;
                b += 1;
            }
        }
        if r as usize > readings.ends.len() || b as usize > bases.ends.len() || b as usize > base_cut.len() {
            return None;
        }

        let trie = build_trie(shared, added, std::str::from_utf8(surface_bytes).ok()?)?;
        Some(Self {
            words,
            costs,
            next_count,
            pos,
            unknown,
            previous,
            next,
            cost,
            kind: kind.to_vec(),
            trie,
            reading_kind: reading_kind.to_vec(),
            reading_at,
            readings,
            base_kind: base_kind.to_vec(),
            base_at,
            base_cut: base_cut.to_vec(),
            bases,
        })
    }

    /// The guesses for one kind of character.
    pub(crate) fn guesses(&self, category: &str) -> Option<&[UnknownWord]> {
        self.unknown.iter().find(|(name, _)| name == category).map(|(_, list)| list.as_slice())
    }

    /// The reading of a word written as `surface`, in katakana, perhaps with `'` in it.
    pub(crate) fn reading(&self, word: usize, surface: &str) -> String {
        match self.reading_kind[word] {
            0 => String::new(),
            2 => self.readings.get(self.reading_at[word] as usize).into(),
            _ => katakana(surface),
        }
    }

    /// The dictionary form of a word written as `surface`.
    pub(crate) fn base(&self, word: usize, surface: &str) -> String {
        if self.base_kind[word] == 0 {
            return surface.into();
        }
        let at = self.base_at[word] as usize;
        let mut drop = usize::from(self.base_cut[at]);
        let mut end = surface.len();
        for c in surface.chars().rev() {
            if drop == 0 {
                break;
            }
            drop = drop.saturating_sub(c.len_utf16());
            end -= c.len_utf8();
        }
        let mut base = String::from(&surface[..end]);
        base.push_str(self.bases.get(at));
        base
    }
}

/// The rows come sorted by surface, so one pass gives the nodes in preorder; a second lays out the children.
fn build_trie(shared: &[u8], added: &[u8], surfaces: &str) -> Option<Trie> {
    const NONE: u32 = u32::MAX;
    let surfaces: Vec<u16> = surfaces.encode_utf16().collect();
    let limit = surfaces.len() + 1;
    if limit >= NONE as usize {
        return None;
    }
    let mut code = vec![0u16; limit];
    let mut first_word = vec![0u32; limit];
    let mut word_count = vec![0u8; limit];
    let mut child = vec![NONE; limit];
    let mut last_child = vec![NONE; limit];
    let mut sibling = vec![NONE; limit];
    let mut path: Vec<usize> = vec![0];
    let mut nodes = 1;
    let mut at = 0;
    for (row, (&keep, &more)) in shared.iter().zip(added).enumerate() {
        if usize::from(keep) >= path.len() {
            return None;
        }
        path.truncate(usize::from(keep) + 1);
        for _ in 0..more {
            let parent = path[path.len() - 1];
            let node = nodes;
            nodes += 1;
            code[node] = *surfaces.get(at)?;
            at += 1;
            let last = last_child[parent];
            if last == NONE {
                child[parent] = node as u32;
            } else {
                // A search among the children takes them to be in order.
                if code[last as usize] >= code[node] {
                    return None;
                }
                sibling[last as usize] = node as u32;
            }
            last_child[parent] = node as u32;
            path.push(node);
        }
        let end = path[path.len() - 1];
        if word_count[end] == 0 {
            first_word[end] = row as u32;
        } else if first_word[end] as usize + usize::from(word_count[end]) != row && word_count[end] < 255 {
            return None;
        }
        word_count[end] = word_count[end].saturating_add(1);
    }

    let mut out = Trie {
        code: vec![0; nodes],
        first_child: vec![0; nodes],
        child_count: vec![0; nodes],
        first_word: vec![0; nodes],
        word_count: vec![0; nodes],
        start: vec![0; 65536],
    };
    let mut queue = vec![0u32; nodes];
    let mut tail = 1;
    for head in 0..nodes {
        let node = queue[head] as usize;
        out.code[head] = code[node];
        out.first_word[head] = first_word[node];
        out.word_count[head] = word_count[node];
        out.first_child[head] = tail as u32;
        let mut c = child[node];
        while c != NONE {
            queue[tail] = c;
            tail += 1;
            c = sibling[c as usize];
        }
        out.child_count[head] = u16::try_from(tail - out.first_child[head] as usize).ok()?;
    }
    for i in 1..=usize::from(out.child_count[0]) {
        out.start[usize::from(out.code[i])] = i as u32;
    }
    Some(out)
}
