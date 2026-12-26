//! Reading gzip (RFC 1952) with DEFLATE inside (RFC 1951).

/// No model comes near this: it stops a small file from filling the memory.
pub(crate) const LIMIT: usize = 64 << 20;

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

/// A Huffman code as a table of every run of bits as long as its longest code: the symbol and its length.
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
        // No wider than it has to be: a file of many small blocks would otherwise spend its time on tables.
        let widest = lengths.iter().copied().max().unwrap_or(0);
        let mut table = vec![0u16; 1 << widest];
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
        let entry = self.table[bits.buffer as usize & (self.table.len() - 1)];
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
    let mut fixed = None;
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
            let dynamic;
            let (literal, distance) = match kind {
                1 => match &mut fixed {
                    Some(codes) => codes,
                    empty => empty.insert(fixed_codes()?),
                },
                2 => {
                    dynamic = dynamic_codes(bits)?;
                    &dynamic
                }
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

#[cfg(test)]
mod tests {
    use super::{crc32, gunzip, LIMIT};

    /// A gzip file around a DEFLATE stream that should give `out`.
    fn gzip(body: &[u8], out: &[u8]) -> Vec<u8> {
        let mut file = vec![0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255];
        file.extend_from_slice(body);
        file.extend_from_slice(&crc32(out).to_le_bytes());
        file.extend_from_slice(&(out.len() as u32).to_le_bytes());
        file
    }

    #[test]
    fn a_file_of_nothing_but_empty_blocks_is_quickly_read() {
        // Four fixed blocks of ten bits each, none the last, then a last one. With a full table made for every block
        // this took minutes.
        let mut body: Vec<u8> = [0x02, 0x08, 0x20, 0x80, 0x00].repeat(200_000);
        body.extend([0x03, 0x00]);
        assert_eq!(gunzip(&gzip(&body, b"")).as_deref(), Some(&b""[..]));
    }

    #[test]
    fn nothing_past_the_limit() {
        // One block with the fixed codes: a zero, then copies of 258 bytes from one back until past the limit.
        let mut body = Vec::new();
        let (mut buffer, mut count) = (0u64, 0u32);
        let mut put = |value: u32, bits: u32| {
            buffer |= u64::from(value) << count;
            count += bits;
            while count >= 8 {
                body.push(buffer as u8);
                buffer >>= 8;
                count -= 8;
            }
        };
        let turned = |code: u32, bits: u32| code.reverse_bits() >> (32 - bits);
        put(0b011, 3);
        put(turned(0x30, 8), 8);
        for _ in 0..LIMIT / 258 + 1 {
            put(turned(0xc5, 8), 8);
            put(0, 5);
        }
        put(0, 7);
        put(0, 8);
        assert_eq!(gunzip(&gzip(&body, b"")), None);
    }

    /// A short run of the longer fuzzing done by hand: whatever follows a gzip header, there is an answer and no panic.
    #[test]
    fn made_up_and_damaged_streams() {
        let mut state = 1u64;
        let mut next = |n: usize| {
            state = state.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1_442_695_040_888_963_407);
            (state >> 33) as usize % n
        };
        for _ in 0..3000 {
            let body: Vec<u8> = (0..next(300)).map(|_| next(256) as u8).collect();
            let mut file = gzip(&body, b"x");
            if next(4) == 0 {
                file[3] = next(32) as u8;
            }
            if next(4) == 0 {
                file.truncate(next(file.len() + 1));
            }
            let _ = gunzip(&file);
        }
    }
}
