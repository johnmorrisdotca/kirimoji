//! The model file: the same one, byte for byte, as the TypeScript version reads.

use std::io::Read;
use std::path::Path;

use crate::checksum::checksum;
use crate::error::{Error, ErrorKind};
use crate::inflate::{gunzip, LIMIT};
use crate::json::{self, Json};
use crate::kana::katakana;

pub(crate) const COST_STEP: i32 = 64;
const FORMAT: f64 = 2.0;
const SECTION_COUNT: usize = 13;
/// A header lists the parts of speech and the guesses, a few thousand bytes. A far longer one is no model, and reading
/// it would take memory and time out of all measure.
const LONGEST_HEADER: usize = 1 << 20;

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

/// How many rows of one kind stand before a row: a count every 32 rows, and the rest looked at when asked.
struct Ranks(Vec<u32>);

impl Ranks {
    fn new(kinds: &[u8], wanted: u8) -> Self {
        let mut before = 0;
        Self(
            kinds
                .chunks(32)
                .map(|block| {
                    let at = before;
                    before += block.iter().filter(|&&k| k == wanted).count() as u32;
                    at
                })
                .collect(),
        )
    }
    fn of(&self, kinds: &[u8], wanted: u8, row: usize) -> usize {
        self.0[row / 32] as usize + kinds[row & !31..row].iter().filter(|&&k| k == wanted).count()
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
    /// `costs[next * previous_count + previous]`, in steps of `COST_STEP`: the cost of one class of word after another.
    /// What may stand before one class lies together, which is how the splitting reads it.
    pub(crate) costs: Vec<i16>,
    pub(crate) previous_count: usize,
    pub(crate) next_count: usize,
    pub(crate) pos: Vec<String>,
    /// By the name of the kind of character, in the order of the file.
    pub(crate) unknown: Vec<(String, Vec<UnknownWord>)>,
    pub(crate) previous: Vec<u16>,
    pub(crate) next: Vec<u16>,
    cost: Vec<i16>,
    pub(crate) kind: Vec<u8>,
    pub(crate) trie: Trie,
    /// The part of speech of a name, which the splitting treats apart.
    pub(crate) proper: Option<usize>,
    reading_kind: Vec<u8>,
    reading_at: Ranks,
    readings: Pool,
    base_kind: Vec<u8>,
    base_at: Ranks,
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
        let path = path.as_ref();
        let mut data = Vec::new();
        // A path such as /dev/zero has no end, so no more is read than a model could be.
        std::fs::File::open(path)
            .and_then(|file| file.take(LIMIT as u64 + 1).read_to_end(&mut data))
            .map_err(|e| Error::new(ErrorKind::Io, format!("{}: {e}", path.display())))?;
        if data.len() > LIMIT {
            return Err(Error::new(ErrorKind::NotAModel, format!("{}: too large to be a model", path.display())));
        }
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
        if length > LONGEST_HEADER {
            return Err(other());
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
        let previous: Vec<u16> = joined(previous_bytes).map(|c| c as u16).collect();
        let next: Vec<u16> = joined(next_bytes).map(|c| c as u16).collect();
        let cost: Vec<i16> = joined(cost_bytes).collect();
        // A base kind is 0 or 1: any other would be looked up among dictionary forms it was not counted with.
        if kind.iter().any(|&k| usize::from(k) >= pos.len()) || base_kind.iter().any(|&k| k > 1) {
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
        let cells = matrix.len() / 2;
        if next_count == 0 || cells == 0 || cells % next_count != 0 {
            return None;
        }
        let previous_count = cells / next_count;
        if after.max().unwrap_or(0) >= next_count || before.max().unwrap_or(0) >= previous_count {
            return None;
        }
        let mut costs = vec![0i16; cells];
        for (at, cost) in joined(matrix).enumerate() {
            costs[at % next_count * previous_count + at / next_count] = cost;
        }

        let readings = Pool::new(std::str::from_utf8(reading_bytes).ok()?);
        let bases = Pool::new(std::str::from_utf8(base_bytes).ok()?);
        let r = reading_kind.iter().filter(|&&k| k == 2).count();
        let b = base_kind.iter().filter(|&&k| k == 1).count();
        if r > readings.ends.len() || b > bases.ends.len() || b > base_cut.len() {
            return None;
        }

        let trie = build_trie(shared, added, std::str::from_utf8(surface_bytes).ok()?)?;
        Some(Self {
            words,
            costs,
            previous_count,
            next_count,
            proper: pos.iter().position(|p| p == "名詞-固有名詞"),
            pos,
            unknown,
            previous,
            next,
            cost,
            kind: kind.to_vec(),
            trie,
            reading_kind: reading_kind.to_vec(),
            reading_at: Ranks::new(reading_kind, 2),
            readings,
            base_kind: base_kind.to_vec(),
            base_at: Ranks::new(base_kind, 1),
            base_cut: base_cut.to_vec(),
            bases,
        })
    }

    /// A word's own cost.
    pub(crate) fn cost(&self, word: usize) -> i32 {
        i32::from(self.cost[word]) * COST_STEP
    }

    /// The guesses for one kind of character.
    pub(crate) fn guesses(&self, category: &str) -> Option<&[UnknownWord]> {
        self.unknown.iter().find(|(name, _)| name == category).map(|(_, list)| list.as_slice())
    }

    /// The reading of a word written as `surface`, in katakana, perhaps with `'` in it.
    pub(crate) fn reading(&self, word: usize, surface: &str) -> String {
        match self.reading_kind[word] {
            0 => String::new(),
            2 => self.readings.get(self.reading_at.of(&self.reading_kind, 2, word)).into(),
            _ => katakana(surface),
        }
    }

    /// The dictionary form of a word written as `surface`.
    pub(crate) fn base(&self, word: usize, surface: &str) -> String {
        if self.base_kind[word] == 0 {
            return surface.into();
        }
        let at = self.base_at.of(&self.base_kind, 1, word);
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

/// The rows come sorted by surface, so their nodes come in preorder, and breadth first is level after level in that same
/// order: one pass counts the nodes of each level, and a second puts each node in its place.
fn build_trie(shared: &[u8], added: &[u8], surfaces: &str) -> Option<Trie> {
    let surfaces_length = surfaces.encode_utf16().count();
    if surfaces_length >= (u32::MAX - 1) as usize {
        return None;
    }
    let mut level: Vec<usize> = Vec::new();
    let mut depth = 0;
    let mut nodes = 1;
    for (&keep, &more) in shared.iter().zip(added) {
        let (keep, more) = (usize::from(keep), usize::from(more));
        if keep > depth {
            return None;
        }
        depth = keep + more;
        if level.len() < depth {
            level.resize(depth, 0);
        }
        for count in &mut level[keep..depth] {
            *count += 1;
        }
        nodes += more;
    }
    if nodes > surfaces_length + 1 {
        return None;
    }
    // Where the next node of each level goes.
    let mut next = 1;
    for count in &mut level {
        let size = *count;
        *count = next;
        next += size;
    }
    let mut out = Trie {
        code: vec![0; nodes],
        first_child: vec![0; nodes],
        child_count: vec![0; nodes],
        first_word: vec![0; nodes],
        word_count: vec![0; nodes],
        start: vec![0; 65536],
    };
    let mut units = surfaces.encode_utf16();
    let mut path: Vec<usize> = vec![0];
    for (row, (&keep, &more)) in shared.iter().zip(added).enumerate() {
        path.truncate(usize::from(keep) + 1);
        for _ in 0..more {
            let parent = path[path.len() - 1];
            let place = &mut level[path.len() - 1];
            let node = *place;
            *place += 1;
            out.code[node] = units.next()?;
            if out.child_count[parent] == 0 {
                out.first_child[parent] = node as u32;
            } else if out.code[node - 1] >= out.code[node] {
                // A search among the children takes them to be in order.
                return None;
            }
            out.child_count[parent] = out.child_count[parent].checked_add(1)?;
            path.push(node);
        }
        let end = path[path.len() - 1];
        if out.word_count[end] == 0 {
            out.first_word[end] = row as u32;
        } else if out.first_word[end] as usize + usize::from(out.word_count[end]) != row && out.word_count[end] < 255 {
            return None;
        }
        out.word_count[end] = out.word_count[end].saturating_add(1);
    }
    for i in 1..=usize::from(out.child_count[0]) {
        out.start[usize::from(out.code[i])] = i as u32;
    }
    Some(out)
}
