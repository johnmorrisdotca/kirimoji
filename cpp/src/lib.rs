//! The C interface declared in `include/kirimoji.h`, which says what each function does. Text goes in and comes out as
//! UTF-8 with its length, not ended by a zero byte, and places are bytes.

// What each pointer has to be is written in the header, where C and C++ callers read it.
#![allow(clippy::missing_safety_doc)]

use std::ptr;
use std::slice;
use std::sync::atomic::{AtomicPtr, Ordering};

use kirimoji::{Error, ErrorKind, Model, Script, Units};

const OK: i32 = 0;
const NOT_A_MODEL: i32 = 1;
const MODEL_CUT_SHORT: i32 = 2;
const MODEL_NEWER: i32 = 3;
const MODEL_DAMAGED: i32 = 4;
const BAD_ARGUMENT: i32 = 5;

fn code(error: &Error) -> i32 {
    match error.kind() {
        ErrorKind::NotAModel => NOT_A_MODEL,
        ErrorKind::ModelCutShort => MODEL_CUT_SHORT,
        ErrorKind::ModelNewer => MODEL_NEWER,
        ErrorKind::ModelDamaged => MODEL_DAMAGED,
        _ => BAD_ARGUMENT,
    }
}

/// Text owned by a result, or by the library.
#[repr(C)]
#[derive(Clone, Copy)]
pub struct KirimojiText {
    data: *const u8,
    length: usize,
}

fn text_of(value: &str) -> KirimojiText {
    KirimojiText { data: value.as_ptr(), length: value.len() }
}

#[repr(C)]
pub struct KirimojiWord {
    surface: KirimojiText,
    start: usize,
    end: usize,
    reading: KirimojiText,
    base: KirimojiText,
    pos: KirimojiText,
    known: i32,
}

#[repr(C)]
pub struct KirimojiPart {
    text: KirimojiText,
    start: usize,
    end: usize,
    reading: KirimojiText,
    has_reading: i32,
}

#[repr(C)]
pub struct KirimojiPiece {
    start: usize,
    end: usize,
    text: KirimojiText,
    space: KirimojiText,
}

#[repr(C)]
pub struct KirimojiCandidate {
    surface: KirimojiText,
    reading: KirimojiText,
    cost: i32,
}

/// A word with its part of speech copied, so that a result does not depend on its model.
struct OwnedWord {
    surface: String,
    start: usize,
    end: usize,
    reading: String,
    base: String,
    pos: String,
    known: bool,
}

pub struct KirimojiWords(Vec<OwnedWord>);
pub struct KirimojiParts(Vec<kirimoji::Part>);
pub struct KirimojiPieces(Vec<kirimoji::Piece>);
pub struct KirimojiCandidates(Vec<kirimoji::Candidate>);
pub struct KirimojiString(String);

unsafe fn report(error: *mut i32, value: i32) {
    if !error.is_null() {
        unsafe { *error = value };
    }
}

/// The bytes a caller gave; a null pointer stands for nothing only when the length is 0.
unsafe fn bytes<'a>(data: *const u8, length: usize) -> Option<&'a [u8]> {
    if length == 0 {
        Some(&[])
    } else if data.is_null() || length > isize::MAX as usize {
        None
    } else {
        Some(unsafe { slice::from_raw_parts(data, length) })
    }
}

/// The model and the text of a call, or nothing with the error said.
unsafe fn arguments<'a>(
    model: *const Model,
    text: *const u8,
    length: usize,
    error: *mut i32,
) -> Option<(&'a Model, &'a str)> {
    let model = unsafe { model.as_ref() };
    let text = unsafe { bytes(text, length) }.and_then(|b| std::str::from_utf8(b).ok());
    let both = model.zip(text);
    unsafe { report(error, if both.is_some() { OK } else { BAD_ARGUMENT }) };
    both
}

fn units_of(units: i32) -> Option<Units> {
    match units {
        0 => Some(Units::Short),
        1 => Some(Units::Long),
        _ => None,
    }
}

fn script_of(script: i32) -> Option<Script> {
    match script {
        0 => Some(Script::Hiragana),
        1 => Some(Script::Katakana),
        2 => Some(Script::Latin),
        _ => None,
    }
}

unsafe fn or_refused<T>(value: Option<T>, error: *mut i32) -> Option<T> {
    if value.is_none() {
        unsafe { report(error, BAD_ARGUMENT) };
    }
    value
}

fn boxed<T>(value: T) -> *mut T {
    Box::into_raw(Box::new(value))
}

unsafe fn free<T>(pointer: *mut T) {
    if !pointer.is_null() {
        drop(unsafe { Box::from_raw(pointer) });
    }
}

/// The model inside the library once it has been asked for, so that freeing another does not read it.
static BUNDLED: AtomicPtr<Model> = AtomicPtr::new(ptr::null_mut());

#[no_mangle]
pub extern "C" fn kirimoji_bundled() -> *const Model {
    let model = Model::bundled();
    BUNDLED.store(ptr::from_ref(model).cast_mut(), Ordering::Release);
    model
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_model_read(data: *const u8, length: usize, error: *mut i32) -> *mut Model {
    let Some(data) = (unsafe { or_refused(bytes(data, length), error) }) else { return ptr::null_mut() };
    match Model::from_bytes(data) {
        Ok(model) => {
            unsafe { report(error, OK) };
            boxed(model)
        }
        Err(e) => {
            unsafe { report(error, code(&e)) };
            ptr::null_mut()
        }
    }
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_model_free(model: *mut Model) {
    // The model inside the library is not the caller's to free.
    if !ptr::eq(model, BUNDLED.load(Ordering::Acquire)) {
        unsafe { free(model) };
    }
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_model_words(model: *const Model) -> usize {
    unsafe { model.as_ref() }.map_or(0, Model::words)
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_split(
    model: *const Model,
    text: *const u8,
    length: usize,
    units: i32,
    error: *mut i32,
) -> *mut KirimojiWords {
    let Some((model, text)) = (unsafe { arguments(model, text, length, error) }) else { return ptr::null_mut() };
    let Some(units) = (unsafe { or_refused(units_of(units), error) }) else { return ptr::null_mut() };
    let words = model
        .split_with(text, units)
        .into_iter()
        .map(|w| OwnedWord {
            surface: w.surface,
            start: w.start,
            end: w.end,
            reading: w.reading,
            base: w.base,
            pos: w.pos.to_owned(),
            known: w.known,
        })
        .collect();
    boxed(KirimojiWords(words))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_words_count(words: *const KirimojiWords) -> usize {
    unsafe { words.as_ref() }.map_or(0, |w| w.0.len())
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_words_get(words: *const KirimojiWords, at: usize, out: *mut KirimojiWord) -> i32 {
    let Some(one) = unsafe { words.as_ref() }.and_then(|w| w.0.get(at)) else { return BAD_ARGUMENT };
    if out.is_null() {
        return BAD_ARGUMENT;
    }
    let w = one;
    let value = KirimojiWord {
        surface: text_of(&w.surface),
        start: w.start,
        end: w.end,
        reading: text_of(&w.reading),
        base: text_of(&w.base),
        pos: text_of(&w.pos),
        known: i32::from(w.known),
    };
    unsafe { out.write(value) };
    OK
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_words_free(words: *mut KirimojiWords) {
    unsafe { free(words) };
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_read(
    model: *const Model,
    text: *const u8,
    length: usize,
    units: i32,
    script: i32,
    error: *mut i32,
) -> *mut KirimojiString {
    let Some((model, text)) = (unsafe { arguments(model, text, length, error) }) else { return ptr::null_mut() };
    let chosen = units_of(units).zip(script_of(script));
    let Some((units, script)) = (unsafe { or_refused(chosen, error) }) else { return ptr::null_mut() };
    boxed(KirimojiString(model.read_with(text, units, script)))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_ruby_html(
    model: *const Model,
    text: *const u8,
    length: usize,
    units: i32,
    error: *mut i32,
) -> *mut KirimojiString {
    let Some((model, text)) = (unsafe { arguments(model, text, length, error) }) else { return ptr::null_mut() };
    let Some(units) = (unsafe { or_refused(units_of(units), error) }) else { return ptr::null_mut() };
    boxed(KirimojiString(kirimoji::parts_to_ruby_html(&model.furigana_with(text, units))))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_string_text(string: *const KirimojiString) -> KirimojiText {
    unsafe { string.as_ref() }.map_or(KirimojiText { data: ptr::null(), length: 0 }, |s| text_of(&s.0))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_string_free(string: *mut KirimojiString) {
    unsafe { free(string) };
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_furigana(
    model: *const Model,
    text: *const u8,
    length: usize,
    units: i32,
    error: *mut i32,
) -> *mut KirimojiParts {
    let Some((model, text)) = (unsafe { arguments(model, text, length, error) }) else { return ptr::null_mut() };
    let Some(units) = (unsafe { or_refused(units_of(units), error) }) else { return ptr::null_mut() };
    boxed(KirimojiParts(model.furigana_with(text, units)))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_parts_count(parts: *const KirimojiParts) -> usize {
    unsafe { parts.as_ref() }.map_or(0, |p| p.0.len())
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_parts_get(parts: *const KirimojiParts, at: usize, out: *mut KirimojiPart) -> i32 {
    let Some(p) = unsafe { parts.as_ref() }.and_then(|p| p.0.get(at)) else { return BAD_ARGUMENT };
    if out.is_null() {
        return BAD_ARGUMENT;
    }
    let value = KirimojiPart {
        text: text_of(&p.text),
        start: p.start,
        end: p.end,
        reading: text_of(p.reading.as_deref().unwrap_or("")),
        has_reading: i32::from(p.reading.is_some()),
    };
    unsafe { out.write(value) };
    OK
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_parts_free(parts: *mut KirimojiParts) {
    unsafe { free(parts) };
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_readings(
    model: *const Model,
    text: *const u8,
    length: usize,
    units: i32,
    script: i32,
    error: *mut i32,
) -> *mut KirimojiPieces {
    let Some((model, text)) = (unsafe { arguments(model, text, length, error) }) else { return ptr::null_mut() };
    let chosen = units_of(units).zip(script_of(script));
    let Some((units, script)) = (unsafe { or_refused(chosen, error) }) else { return ptr::null_mut() };
    boxed(KirimojiPieces(model.readings(text, units, script)))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_pieces_count(pieces: *const KirimojiPieces) -> usize {
    unsafe { pieces.as_ref() }.map_or(0, |p| p.0.len())
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_pieces_get(pieces: *const KirimojiPieces, at: usize, out: *mut KirimojiPiece) -> i32 {
    let Some(p) = unsafe { pieces.as_ref() }.and_then(|p| p.0.get(at)) else { return BAD_ARGUMENT };
    if out.is_null() {
        return BAD_ARGUMENT;
    }
    let value = KirimojiPiece { start: p.start, end: p.end, text: text_of(&p.text), space: text_of(&p.space) };
    unsafe { out.write(value) };
    OK
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_pieces_free(pieces: *mut KirimojiPieces) {
    unsafe { free(pieces) };
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_words_at(
    model: *const Model,
    text: *const u8,
    length: usize,
    start: usize,
    error: *mut i32,
) -> *mut KirimojiCandidates {
    let Some((model, text)) = (unsafe { arguments(model, text, length, error) }) else { return ptr::null_mut() };
    boxed(KirimojiCandidates(model.words_at(text, start)))
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_candidates_count(candidates: *const KirimojiCandidates) -> usize {
    unsafe { candidates.as_ref() }.map_or(0, |c| c.0.len())
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_candidates_get(
    candidates: *const KirimojiCandidates,
    at: usize,
    out: *mut KirimojiCandidate,
) -> i32 {
    let Some(c) = unsafe { candidates.as_ref() }.and_then(|c| c.0.get(at)) else { return BAD_ARGUMENT };
    if out.is_null() {
        return BAD_ARGUMENT;
    }
    let value = KirimojiCandidate { surface: text_of(&c.surface), reading: text_of(&c.reading), cost: c.cost };
    unsafe { out.write(value) };
    OK
}

#[no_mangle]
pub unsafe extern "C" fn kirimoji_candidates_free(candidates: *mut KirimojiCandidates) {
    unsafe { free(candidates) };
}

/// The English name of a part of speech, into the library's own text; a name it does not have is given back as it came.
#[no_mangle]
pub unsafe extern "C" fn kirimoji_pos_name(pos: *const u8, length: usize) -> KirimojiText {
    match unsafe { bytes(pos, length) }.and_then(|b| std::str::from_utf8(b).ok()) {
        Some(pos) => text_of(kirimoji::pos_name(pos)),
        None => KirimojiText { data: ptr::null(), length: 0 },
    }
}
