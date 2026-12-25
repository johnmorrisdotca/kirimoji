const PRIME: u32 = 16_777_619;

/// A 32-bit sum of the bytes, read as little-endian words. Four chains of FNV-1a run side by side.
pub(crate) fn checksum(bytes: &[u8]) -> u32 {
    let mut sums = [1u32, 2, 3, 4];
    let mut blocks = bytes.chunks_exact(16);
    for block in &mut blocks {
        for (sum, word) in sums.iter_mut().zip(block.chunks_exact(4)) {
            *sum = (*sum ^ u32::from_le_bytes([word[0], word[1], word[2], word[3]])).wrapping_mul(PRIME);
        }
    }
    let [mut a, b, c, d] = sums;
    // What does not fill a block of four words is summed byte by byte.
    for &byte in blocks.remainder() {
        a = (a ^ u32::from(byte)).wrapping_mul(PRIME);
    }
    a ^ b.rotate_left(8) ^ c.rotate_left(16) ^ d.rotate_left(24)
}
