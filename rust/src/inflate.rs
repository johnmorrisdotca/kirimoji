//! Reading gzip (RFC 1952) with DEFLATE inside (RFC 1951).

/// No model comes near this: it stops a small file from filling the memory.
const LIMIT: usize = 256 << 20;

struct Bits<'a> {
    data: &'a [u8],
    at: usize,
    buffer: u64,
    count: u32,
}

impl Bits<'_> {
    fn fill(&mut self) {
        while self.count <= 56 && self.at < self.data.len() {
            self.buffer |= u64::from(self.data[self.at]) << self.count;
            self.at += 1;
            self.count += 8;
        }
    }

    fn take(&mut self, n: u32) -> Option<u32> {
        if self.count < n {
            self.fill();
            if self.count < n {
                return None;
            }
        }
        let value = (self.buffer & ((1u64 << n) - 1)) as u32;
        self.buffer >>= n;
        self.count -= n;
        Some(value)
    }
}

/// A Huffman code as a table of every run of 15 bits: the symbol and its length.
struct Code {
    table: Vec<u16>,
}

impl Code {
    fn new(lengths: &[u8]) -> Option<Self> {
        let mut counts = [0u32; 16];
        for &length in lengths {
            counts[usize::from(length)] += 1;
        }
        counts[0] = 0;
        let mut next = [0u32; 16];
        let mut code = 0;
        for bits in 1..16 {
            code = (code + counts[bits - 1]) << 1;
            next[bits] = code;
            if code + counts[bits] > 1 << bits {
                return None;
            }
        }
        let mut table = vec![0u16; 1 << 15];
        for (symbol, &length) in lengths.iter().enumerate() {
            if length == 0 {
                continue;
            }
            let code = next[usize::from(length)];
            next[usize::from(length)] += 1;
            // Codes are written from their first bit, so they are looked up turned round.
            let mut at = (code.reverse_bits() >> (32 - u32::from(length))) as usize;
            while at < table.len() {
                table[at] = (symbol as u16) << 4 | u16::from(length);
                at += 1 << length;
            }
        }
        Some(Self { table })
    }

    fn read(&self, bits: &mut Bits) -> Option<u16> {
        if bits.count < 15 {
            bits.fill();
        }
        let entry = self.table[(bits.buffer & 0x7fff) as usize];
        let length = u32::from(entry & 15);
        if length == 0 || length > bits.count {
            return None;
        }
        bits.buffer >>= length;
        bits.count -= length;
        Some(entry >> 4)
    }
}

const LENGTH_BASE: [u16; 29] =
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRA: [u8; 29] = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DISTANCE_BASE: [u16; 30] = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
    8193, 12289, 16385, 24577,
];
const DISTANCE_EXTRA: [u8; 30] =
    [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER: [usize; 19] = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

fn dynamic_codes(bits: &mut Bits) -> Option<(Code, Code)> {
    let literals = bits.take(5)? as usize + 257;
    let distances = bits.take(5)? as usize + 1;
    let meta = bits.take(4)? as usize + 4;
    let mut meta_lengths = [0u8; 19];
    for &at in ORDER.iter().take(meta) {
        meta_lengths[at] = bits.take(3)? as u8;
    }
    let meta_code = Code::new(&meta_lengths)?;
    let mut lengths = Vec::with_capacity(literals + distances);
    while lengths.len() < literals + distances {
        let (value, times) = match meta_code.read(bits)? {
            symbol @ 0..=15 => (symbol as u8, 1),
            16 => (*lengths.last()?, 3 + bits.take(2)?),
            17 => (0, 3 + bits.take(3)?),
            _ => (0, 11 + bits.take(7)?),
        };
        for _ in 0..times {
            lengths.push(value);
        }
    }
    if lengths.len() > literals + distances {
        return None;
    }
    Some((Code::new(&lengths[..literals])?, Code::new(&lengths[literals..])?))
}

fn fixed_codes() -> Option<(Code, Code)> {
    let mut lengths = [8u8; 288];
    lengths[144..256].fill(9);
    lengths[256..280].fill(7);
    Some((Code::new(&lengths)?, Code::new(&[5; 30])?))
}

fn inflate(bits: &mut Bits, out: &mut Vec<u8>) -> Option<()> {
    loop {
        let last = bits.take(1)? == 1;
        let kind = bits.take(2)?;
        if kind == 0 {
            bits.take(bits.count % 8)?;
            let length = bits.take(16)?;
            if bits.take(16)? != !length & 0xffff || out.len() + length as usize > LIMIT {
                return None;
            }
            for _ in 0..length {
                out.push(bits.take(8)? as u8);
            }
        } else {
            let (literal, distance) = match kind {
                1 => fixed_codes()?,
                2 => dynamic_codes(bits)?,
                _ => return None,
            };
            loop {
                let symbol = literal.read(bits)?;
                if symbol < 256 {
                    out.push(symbol as u8);
                } else if symbol == 256 {
                    break;
                } else {
                    let index = usize::from(symbol - 257);
                    let length = usize::from(*LENGTH_BASE.get(index)?)
                        + bits.take(u32::from(*LENGTH_EXTRA.get(index)?))? as usize;
                    let index = usize::from(distance.read(bits)?);
                    let back = usize::from(*DISTANCE_BASE.get(index)?)
                        + bits.take(u32::from(*DISTANCE_EXTRA.get(index)?))? as usize;
                    let start = out.len().checked_sub(back)?;
                    for at in start..start + length {
                        let byte = out[at];
                        out.push(byte);
                    }
                }
                if out.len() > LIMIT {
                    return None;
                }
            }
        }
        if last {
            return Some(());
        }
    }
}

/// The CRC-32 of RFC 1952, eight bytes at a time (Kounavis and Berry, 2005).
fn crc32(data: &[u8]) -> u32 {
    let mut tables = [[0u32; 256]; 8];
    for (n, entry) in tables[0].iter_mut().enumerate() {
        let mut c = n as u32;
        for _ in 0..8 {
            c = if c & 1 == 1 { 0xedb8_8320 ^ (c >> 1) } else { c >> 1 };
        }
        *entry = c;
    }
    for k in 1..8 {
        for n in 0..256 {
            let c = tables[k - 1][n];
            tables[k][n] = tables[0][(c & 0xff) as usize] ^ (c >> 8);
        }
    }
    let at = |k: usize, value: u32| tables[k][(value & 0xff) as usize];
    let mut blocks = data.chunks_exact(8);
    let mut c = !0u32;
    for block in &mut blocks {
        let low = c ^ u32::from_le_bytes([block[0], block[1], block[2], block[3]]);
        let high = u32::from_le_bytes([block[4], block[5], block[6], block[7]]);
        c = at(7, low) ^ at(6, low >> 8) ^ at(5, low >> 16) ^ at(4, low >> 24);
        c ^= at(3, high) ^ at(2, high >> 8) ^ at(1, high >> 16) ^ at(0, high >> 24);
    }
    !blocks.remainder().iter().fold(c, |c, &byte| at(0, c ^ u32::from(byte)) ^ (c >> 8))
}

/// The contents of a gzip file of one member, or nothing when it is cut short or damaged.
pub(crate) fn gunzip(data: &[u8]) -> Option<Vec<u8>> {
    if data.len() < 18 || data[0] != 0x1f || data[1] != 0x8b || data[2] != 8 {
        return None;
    }
    let flags = data[3];
    let mut at = 10;
    if flags & 4 != 0 {
        at += 2 + usize::from(u16::from_le_bytes([*data.get(at)?, *data.get(at + 1)?]));
    }
    for flag in [8, 16] {
        if flags & flag != 0 {
            at += data.get(at..)?.iter().position(|&b| b == 0)? + 1;
        }
    }
    if flags & 2 != 0 {
        at += 2;
    }
    let body = data.get(at..data.len() - 8)?;
    let tail = &data[data.len() - 8..];
    let size = u32::from_le_bytes([tail[4], tail[5], tail[6], tail[7]]);
    let mut out = Vec::with_capacity((size as usize).min(body.len().saturating_mul(8)).min(LIMIT));
    let mut bits = Bits { data: body, at: 0, buffer: 0, count: 0 };
    inflate(&mut bits, &mut out)?;
    let sum = u32::from_le_bytes([tail[0], tail[1], tail[2], tail[3]]);
    (out.len() as u32 == size && crc32(&out) == sum).then_some(out)
}
