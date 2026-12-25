//! What is refused, and that nothing given to the crate makes it panic.

use kirimoji::{ErrorKind, Model};

const SMALL: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/models/s.bin.gz");

fn kind(data: &[u8]) -> ErrorKind {
    Model::from_bytes(data).expect_err("the data is refused").kind()
}

/// The model decompressed, as a `.bin` file holds it.
fn unpacked() -> Option<Vec<u8>> {
    let output = std::process::Command::new("gzip").args(["-dc", SMALL]).output().ok()?;
    output.status.success().then_some(output.stdout)
}

#[test]
fn what_is_no_model() {
    assert_eq!(kind(b""), ErrorKind::NotAModel);
    assert_eq!(kind(b"not a model at all"), ErrorKind::NotAModel);
    assert_eq!(kind(&[0, 0, 0, 0, b'{']), ErrorKind::NotAModel);
    assert_eq!(kind(&[255, 255, 255, 255, b'{', b'}']), ErrorKind::ModelCutShort);
    assert_eq!(kind(&[0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 0]), ErrorKind::ModelCutShort);
    assert_eq!(Model::open("no/such/file").expect_err("no file").kind(), ErrorKind::Io);
    let header = br#"{"format":3}"#;
    let newer: Vec<u8> = (header.len() as u32).to_le_bytes().iter().chain(header).copied().collect();
    assert_eq!(kind(&newer), ErrorKind::ModelNewer);
    // Brackets without end are not followed to their end.
    let deep = [(100_000u32).to_le_bytes().to_vec(), b"{".to_vec(), vec![b'['; 99_999]].concat();
    assert_eq!(kind(&deep), ErrorKind::NotAModel);
}

#[test]
fn a_model_cut_or_changed() {
    let packed = std::fs::read(SMALL).expect("models/s.bin.gz: run sh scripts/native-models.sh");
    assert!(Model::from_bytes(&packed).expect("a model").words() > 1000);
    for cut in (0..packed.len()).step_by(packed.len() / 40) {
        assert!(Model::from_bytes(&packed[..cut]).is_err(), "cut at {cut}");
    }
    let Some(plain) = unpacked() else { return };
    assert!(Model::from_bytes(&plain).is_ok());
    assert_eq!(kind(&plain[..plain.len() - 1]), ErrorKind::ModelCutShort);
    let mut longer = plain.clone();
    longer.push(0);
    assert_eq!(kind(&longer), ErrorKind::ModelCutShort);
    let mut changed = plain.clone();
    changed[plain.len() / 2] ^= 1;
    assert_eq!(kind(&changed), ErrorKind::ModelDamaged);
}

/// The same sum as the crate's, to give a changed file a right one.
fn sum(bytes: &[u8]) -> u32 {
    let mut sums = [1u32, 2, 3, 4];
    let mut blocks = bytes.chunks_exact(16);
    for block in &mut blocks {
        for (sum, word) in sums.iter_mut().zip(block.chunks_exact(4)) {
            *sum = (*sum ^ u32::from_le_bytes([word[0], word[1], word[2], word[3]])).wrapping_mul(16_777_619);
        }
    }
    let [mut a, b, c, d] = sums;
    for &byte in blocks.remainder() {
        a = (a ^ u32::from(byte)).wrapping_mul(16_777_619);
    }
    a ^ b.rotate_left(8) ^ c.rotate_left(16) ^ d.rotate_left(24)
}

/// The file with its sum made right again.
fn summed(mut bytes: Vec<u8>) -> Vec<u8> {
    let end = bytes.len() - 4;
    let right = sum(&bytes[..end]).to_le_bytes();
    bytes[end..].copy_from_slice(&right);
    bytes
}

/// The sizes of the sections, as the header lists them.
fn sections(plain: &[u8]) -> Vec<usize> {
    let header =
        std::str::from_utf8(&plain[4..4 + u32::from_le_bytes([plain[0], plain[1], plain[2], plain[3]]) as usize])
            .expect("a header");
    let list = &header[header.find("\"sections\":[").expect("sections") + 12..];
    list[..list.find(']').expect("an end")].split(',').map(|n| n.trim().parse().expect("a size")).collect()
}

/// A base kind that is neither 0 nor 1 sent the lookup of dictionary forms past their end.
#[test]
fn a_base_kind_that_does_not_exist() {
    let Some(mut plain) = unpacked() else { return };
    let sizes = sections(&plain);
    let header = 4 + u32::from_le_bytes([plain[0], plain[1], plain[2], plain[3]]) as usize;
    // The eleventh section of thirteen.
    let start = header + sizes[..10].iter().sum::<usize>();
    plain[start + sizes[10] - 1] = 2;
    assert_eq!(kind(&summed(plain)), ErrorKind::ModelDamaged);
}

#[test]
fn what_is_too_large_to_be_a_model() {
    let header = [b"{\"a\":[".to_vec(), b"1,".repeat(1 << 20), b"1]}".to_vec()].concat();
    let file = [(header.len() as u32).to_le_bytes().to_vec(), header].concat();
    assert_eq!(kind(&file), ErrorKind::NotAModel);
    if cfg!(unix) {
        assert_eq!(Model::open("/dev/zero").expect_err("no end").kind(), ErrorKind::NotAModel);
    }
}

/// A file made to do harm: its sum is right and its contents are not. Whatever it holds, reading it and splitting with
/// it must not panic.
#[test]
fn a_model_made_wrong_on_purpose() {
    let Some(plain) = unpacked() else { return };
    let header = 4 + u32::from_le_bytes([plain[0], plain[1], plain[2], plain[3]]) as usize;
    let end = plain.len() - 4;
    let text = "東京都に住む人が三本の傘を買った。ABC 123 😀";
    let mut state = 1u64;
    let mut next = |n: usize| {
        state = state.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1_442_695_040_888_963_407);
        (state >> 33) as usize % n
    };
    let mut read = 0;
    for round in 0..600 {
        let mut bytes = plain.clone();
        for _ in 0..1 + round % 7 {
            // Every third round changes the header, where the sizes are.
            let at = if round % 3 == 0 { 4 + next(header - 4) } else { header + next(end - header) };
            bytes[at] = if round % 3 == 0 { b"0123456789,[]{}\"-.e "[next(20)] } else { next(256) as u8 };
        }
        let right = sum(&bytes[..end]).to_le_bytes();
        bytes[end..].copy_from_slice(&right);
        if let Ok(model) = Model::from_bytes(&bytes) {
            read += 1;
            let _ = model.ruby_html(text);
            let _ = model.read_with(text, kirimoji::Units::Long, kirimoji::Script::Latin);
            let _ = model.words_at(text, 0);
        }
    }
    println!("{read} of 600 were taken");
}
