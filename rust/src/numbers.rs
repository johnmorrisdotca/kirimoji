//! Numbers and what they count are read by rule: the sounds at the join change (一本 is イッポン, 三本 サンボン).

use crate::unicode::nfkc;
use crate::word::Word;

const ONE: [&str; 10] = ["ゼロ", "イチ", "ニ", "サン", "ヨン", "ゴ", "ロク", "ナナ", "ハチ", "キュウ"];
const KANJI_DIGITS: &str = "〇一二三四五六七八九";
const KANJI_NUMBER: &str = "〇一二三四五六七八九十百千万億兆";

fn digit_of(c: char) -> Option<usize> {
    KANJI_DIGITS.chars().position(|d| d == c)
}

fn is_figure(c: char) -> bool {
    matches!(c, '0'..='9' | '０'..='９')
}

/// Digits, perhaps with a comma or a point between two of them.
pub(crate) fn is_digits(text: &str) -> bool {
    // Nearly every word fails at its first character.
    text.chars().next().is_some_and(is_figure)
        && text.split([',', '.', '，', '．']).all(|part| !part.is_empty() && part.chars().all(is_figure))
}

fn is_kanji_number(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| KANJI_NUMBER.contains(c))
}

/// Whether a word is a number, in digits or in kanji.
pub(crate) fn is_number(surface: &str) -> bool {
    is_digits(surface) || is_kanji_number(surface)
}

fn place(c: char) -> &'static str {
    match c {
        '十' => "ジュウ",
        '百' => "ヒャク",
        '千' => "セン",
        '万' => "マン",
        '億' => "オク",
        '兆' => "チョウ",
        _ => "",
    }
}

// A place word changes after some digits, and changes them: 六百 is ロッピャク.
fn joined_sound(place: char, before: &str) -> Option<(&'static str, &'static str)> {
    Some(match (place, before) {
        ('百', "サン") => ("サン", "ビャク"),
        ('百', "ロク") => ("ロッ", "ピャク"),
        ('百', "ハチ") => ("ハッ", "ピャク"),
        ('千', "イチ") => ("イッ", "セン"),
        ('千', "サン") => ("サン", "ゼン"),
        ('千', "ハチ") => ("ハッ", "セン"),
        ('兆', "イチ") => ("イッ", "チョウ"),
        ('兆', "ハチ") => ("ハッ", "チョウ"),
        ('兆', "ジュウ") => ("ジュッ", "チョウ"),
        _ => return None,
    })
}

/// The reading of each character of a number written in kanji, with the sound changes between them.
fn read_kanji(text: &str) -> Vec<&'static str> {
    let mut out: Vec<&'static str> = Vec::new();
    for c in text.chars() {
        if let Some(digit) = digit_of(c) {
            out.push(ONE[digit]);
            continue;
        }
        let mut said = place(c);
        if let Some(last) = out.last_mut() {
            if let Some((before, after)) = joined_sound(c, last) {
                *last = before;
                said = after;
            }
        }
        out.push(said);
    }
    out
}

/// What JavaScript's `Number` makes of one character, as far as `spell` can meet.
fn number_of_char(c: char) -> Option<usize> {
    match c {
        '0'..='9' => Some(c as usize - '0' as usize),
        c if crate::unicode::is_space(c) => Some(0),
        _ => None,
    }
}

fn spell(written: &str) -> String {
    nfkc(written).chars().map(|d| number_of_char(d).map_or("", |d| ONE[d])).collect()
}

/// Whether kanji digits are places of one number: with a 〇 among them, four or more, or a year.
fn positional(written: &str, after: Option<&str>) -> bool {
    let length = written.chars().count();
    if length < 2 || written.chars().any(|c| digit_of(c).is_none()) {
        return false;
    }
    written.contains('〇') || length > 3 || (length > 2 && after.is_some_and(|a| a.starts_with('年')))
}

/// A number written in digits, as it is said: 1,500 is センゴヒャク, 3.5 サンテンゴ.
fn read_digits(written: &str) -> String {
    let plain = nfkc(written).replace(',', "");
    let mut parts = plain.split('.');
    let whole = parts.next().unwrap_or("");
    let length = whole.chars().count();
    // Codes and telephone numbers, which start with 0 or are very long, are said digit by digit.
    let mut out = if length > 16 || (length > 1 && whole.starts_with('0')) {
        spell(whole)
    } else if whole == "0" {
        "ゼロ".into()
    } else {
        let mut kanji = String::new();
        let mut padded: Vec<char> = vec!['0'; 16 - length];
        padded.extend(whole.chars());
        for (i, unit) in ["兆", "億", "万", ""].iter().enumerate() {
            let group = &padded[i * 4..i * 4 + 4];
            if group.iter().all(|&d| d == '0') {
                continue;
            }
            for (&d, place) in group.iter().zip(["千", "百", "十", ""]) {
                if d == '0' {
                    continue;
                }
                // 十, 百 and 千 are said without イチ.
                if !(d == '1' && !place.is_empty()) {
                    if let Some(c) = d.to_digit(10).and_then(|d| KANJI_DIGITS.chars().nth(d as usize)) {
                        kanji.push(c);
                    }
                }
                kanji.push_str(place);
            }
            kanji.push_str(unit);
        }
        read_kanji(&kanji).concat()
    };
    for part in parts {
        out.push_str("テン");
        out.push_str(&spell(part));
    }
    out
}

/// What a counter does to the number before it. `stop` lists the last sounds of a number that become a small ッ;
/// `voiced` and `half` give the counter's other forms and the numbers that call for them.
struct Counter {
    reading: &'static str,
    stop: &'static str,
    half: Option<(&'static str, &'static str)>,
    voiced: Option<(&'static str, &'static str)>,
    four: Option<&'static str>,
    seven: Option<&'static str>,
    nine: Option<&'static str>,
}

// Last sounds, by name: 1, 6, 8, 10 and 100.
const HK: &str = "1 6 8 10 100";
const S: &str = "1 8 10";

// Counters of the Chinese kind whose sound does not change, only the number's.
const PLAIN_HK: &str = "期:キ 機:キ 基:キ 曲:キョク 局:キョク 巻:カン 館:カン 艦:カン 貫:カン 校:コウ 港:コウ 項:コウ 戸:コ 県:ケン 区:ク \
級:キュウ 球:キュウ 句:ク 画:カク 脚:キャク 拠点:キョテン カ国:カコク か国:カコク ヶ国:カコク ヵ国:カコク \
カ所:カショ か所:カショ ヶ所:カショ ヵ所:カショ 箇所:カショ カ年:カネン か年:カネン ヶ年:カネン カ条:カジョウ か条:カジョウ ヶ条:カジョウ \
項目:コウモク 科目:カモク 区画:クカク 区間:クカン 局面:キョクメン 系統:ケイトウ 機種:キシュ 回忌:カイキ";
const PLAIN_S: &str =
    "周:シュウ 周年:シュウネン 周忌:シュウキ 社:シャ 首:シュ 種:シュ 種類:シュルイ 州:シュウ 章:ショウ 勝:ショウ \
床:ショウ 症:ショウ 食:ショク 親等:シントウ 審:シン 戦:セン 線:セン 選:セン 席:セキ 隻:セキ 節:セツ 世紀:セイキ \
世帯:セタイ 作:サク 層:ソウ 艘:ソウ 双:ソウ セット:セット サイクル:サイクル 丁目:チョウメ 着:チャク \
店:テン 等:トウ 棟:トウ 通:ツウ 滴:テキ 車線:シャセン 種目:シュモク 周目:シュウメ";

const fn counter(reading: &'static str, stop: &'static str) -> Counter {
    Counter { reading, stop, half: None, voiced: None, four: None, seven: None, nine: None }
}

fn counter_of(surface: &str) -> Option<Counter> {
    let plain = |list: &'static str, stop| {
        list.split(' ')
            .filter_map(|pair| pair.split_once(':'))
            .find(|(name, _)| *name == surface)
            .map(|(_, reading)| counter(reading, stop))
    };
    let changing =
        |reading, half: &'static str, when: &'static str| Counter { half: Some((half, when)), ..counter(reading, HK) };
    let both = |reading, half: &'static str, when: &'static str, voiced: &'static str, also: &'static str| Counter {
        voiced: Some((voiced, also)),
        ..changing(reading, half, when)
    };
    let voiced = |reading, stop, voiced: &'static str, when: &'static str| Counter {
        voiced: Some((voiced, when)),
        ..counter(reading, stop)
    };
    Some(match surface {
        "敗" => changing("ハイ", "パイ", "1 3 6 8 10 100"),
        "波" => changing("ハ", "パ", "1 3 6 8 10 100"),
        "班" | "版" => changing("ハン", "パン", "1 3 6 8 10 100"),
        "編" | "篇" => changing("ヘン", "ペン", "1 3 6 8 10 100"),
        "遍" => both("ヘン", "ペン", "1 6 8 10 100", "ベン", "3"),
        "票" | "俵" => both("ヒョウ", "ピョウ", "1 6 8 10 100", "ビョウ", "3 1000 10000"),
        "品" => changing("ヒン", "ピン", "1 3 6 8 10 100"),
        "筆" => changing("ヒツ", "ピツ", "1 6 8 10 100"),
        "拍" => changing("ハク", "パク", "1 3 4 6 8 10 100"),
        "本" => both("ホン", "ポン", "1 6 8 10 100", "ボン", "3 1000 10000"),
        "匹" => both("ヒキ", "ピキ", "1 6 8 10 100", "ビキ", "3 1000 10000"),
        "杯" => both("ハイ", "パイ", "1 6 8 10 100", "バイ", "3 1000 10000"),
        "分" => changing("フン", "プン", "1 3 4 6 8 10 100"),
        "個" => counter("コ", HK),
        "回" => counter("カイ", HK),
        "階" => voiced("カイ", HK, "ガイ", "3"),
        "軒" => voiced("ケン", HK, "ゲン", "3 1000"),
        "件" => counter("ケン", HK),
        "ヶ月" | "か月" | "カ月" => counter("カゲツ", HK),
        "足" => voiced("ソク", S, "ゾク", "3 1000"),
        "冊" => counter("サツ", S),
        "歳" | "才" => counter("サイ", S),
        "点" => counter("テン", S),
        "週" => counter("シュウ", S),
        "週間" => counter("シュウカン", S),
        "頭" => counter("トウ", S),
        "発" => changing("ハツ", "パツ", "1 3 4 6 8 10 100"),
        "泊" => changing("ハク", "パク", "1 3 4 6 8 10 100"),
        "歩" => changing("ホ", "ポ", "1 3 4 6 8 10 100"),
        "缶" => counter("カン", HK),
        "キロ" => counter("キロ", HK),
        "キロメートル" => counter("キロメートル", HK),
        "センチ" => counter("センチ", S),
        "パーセント" | "%" | "％" => counter("パーセント", S),
        "ポイント" => counter("ポイント", S),
        "ページ" => counter("ページ", S),
        "トン" => counter("トン", S),
        "秒" => counter("ビョウ", ""),
        "枚" => counter("マイ", ""),
        "台" => counter("ダイ", ""),
        "番" => counter("バン", ""),
        "円" => Counter { four: Some("ヨ"), ..counter("エン", "") },
        "年" => Counter { four: Some("ヨ"), ..counter("ネン", "") },
        "人" => Counter { four: Some("ヨ"), ..counter("ニン", "") },
        "時" => Counter { four: Some("ヨ"), seven: Some("シチ"), nine: Some("ク"), ..counter("ジ", "") },
        "時間" => Counter { four: Some("ヨ"), nine: Some("ク"), ..counter("ジカン", "") },
        "月" => Counter { four: Some("シ"), seven: Some("シチ"), nine: Some("ク"), ..counter("ガツ", "") },
        _ => return plain(PLAIN_HK, HK).or_else(|| plain(PLAIN_S, S)),
    })
}

/// The days of the month, and the counts of days, that are said in the old way.
fn day(value: f64) -> Option<&'static str> {
    Some(match value {
        2.0 => "フツ",
        3.0 => "ミッ",
        4.0 => "ヨッ",
        5.0 => "イツ",
        6.0 => "ムイ",
        7.0 => "ナノ",
        8.0 => "ヨウ",
        9.0 => "ココノ",
        10.0 => "トオ",
        20.0 => "ハツ",
        _ => return None,
    })
}
const THINGS: [&str; 10] = ["", "ヒト", "フタ", "ミッ", "ヨッ", "イツ", "ムッ", "ナナ", "ヤッ", "ココノ"];

fn number_value(written: &str) -> f64 {
    let plain = nfkc(written).replace(',', "");
    if !plain.is_empty() && plain.chars().all(|c| c.is_ascii_digit() || c == '.') {
        return plain.parse().unwrap_or(f64::NAN);
    }
    let (mut total, mut group, mut digit) = (0.0f64, 0.0f64, 0.0f64);
    let or_one = |n: f64| if n == 0.0 || n.is_nan() { 1.0 } else { n };
    for c in plain.chars() {
        if let Some(d) = digit_of(c) {
            digit = digit * 10.0 + d as f64;
        } else if matches!(c, '十' | '百' | '千') {
            group += or_one(digit)
                * if c == '十' {
                    10.0
                } else if c == '百' {
                    100.0
                } else {
                    1000.0
                };
            digit = 0.0;
        } else {
            total += or_one(group + digit)
                * if c == '万' {
                    1e4
                } else if c == '億' {
                    1e8
                } else {
                    1e12
                };
            group = 0.0;
            digit = 0.0;
        }
    }
    total + group + digit
}

/// The name the tables give the last sound of a number: 16 ends in 6, 30 in 10, 300 in 100.
fn ending(value: f64) -> String {
    if !value.is_finite() || value.fract() != 0.0 {
        return String::new();
    }
    for place in [10000.0, 1000.0, 100.0, 10.0] {
        if value % (place * 10.0) == 0.0 {
            continue;
        }
        if value % place == 0.0 {
            return format!("{place}");
        }
    }
    format!("{}", value % 10.0)
}

fn replace_end(text: &mut String, from: &str, to: &str) {
    if text.ends_with(from) {
        text.truncate(text.len() - from.len());
        text.push_str(to);
    }
}

/// Changes the last of a number's readings, and the counter's, for each other.
fn join(tail: &mut String, value: f64, counter: &mut Word, form: &Counter) {
    let last = ending(value);
    let has = |list: &str| !last.is_empty() && list.split(' ').any(|one| one == last);
    for (sound, plain, other) in [("4", "ヨン", form.four), ("7", "ナナ", form.seven), ("9", "キュウ", form.nine)]
    {
        if let Some(other) = other.filter(|_| last == sound) {
            replace_end(tail, plain, other);
        }
    }
    if has(form.stop) && matches!(tail.chars().last(), Some('チ' | 'ク' | 'ウ')) {
        tail.pop();
        tail.push('ッ');
    }
    let changed = form.half.filter(|(_, when)| has(when)).or_else(|| form.voiced.filter(|(_, when)| has(when)));
    counter.reading = changed.map_or(form.reading, |(said, _)| said).into();
}

/// Whether a word counts what a number before it says: 本, 人, 日.
pub(crate) fn is_counter(surface: &str) -> bool {
    matches!(surface, "日" | "日間" | "つ" | "切れ") || counter_of(surface).is_some()
}

// Only the place is moved: copying the surface at every step would take the square of a long number's length.
fn extend(word: &mut Word, next: &Word) {
    word.end = next.end;
    word.known = word.known && next.known;
}

/// One word as several, in the order of its parts; their readings are left to the rules that follow.
fn cut<'m>(word: &Word<'m>, parts: &[&str]) -> Vec<Word<'m>> {
    let mut start = word.start;
    parts
        .iter()
        .map(|&surface| {
            let piece = Word {
                surface: surface.into(),
                start,
                end: start + surface.len(),
                reading: String::new(),
                base: surface.into(),
                pos: if surface == "、" { "補助記号-読点" } else { word.pos },
                known: word.known,
                apart: word.apart.clone(),
                counted: word.counted,
            };
            start = piece.end;
            piece
        })
        .collect()
}

/// Two counts side by side, such as 一、二 (one or two).
fn either_of(surface: &str) -> Option<(&str, &str)> {
    let count =
        |part: &str| !part.is_empty() && part.chars().all(|c| is_figure(c) || "一二三四五六七八九十".contains(c));
    surface.split_once('、').filter(|(a, b)| count(a) && count(b))
}

/// A number and what it counts that is also someone's name: 三本 is さんぼん until the words say it is a person.
fn counted_name(surface: &str) -> Option<(&str, &str)> {
    let at = surface.find(|c| !"一二三四五六七八九十".contains(c))?;
    let (number, counter) = surface.split_at(at);
    (!number.is_empty() && matches!(counter, "本" | "枚" | "冊" | "匹" | "杯" | "個" | "台" | "回" | "件"))
        .then_some((number, counter))
}

fn addressed(surface: &str) -> bool {
    matches!(
        surface,
        "さん"
            | "氏"
            | "君"
            | "くん"
            | "ちゃん"
            | "様"
            | "さま"
            | "先生"
            | "家"
            | "町"
            | "村"
            | "市"
            | "郡"
            | "区"
            | "駅"
    )
}

/// Joins the digits of one number into one word, and reads numbers and their counters.
pub(crate) fn read_numbers<'m>(input: &str, words: Vec<Word<'m>>) -> Vec<Word<'m>> {
    let mut out: Vec<Word<'m>> = Vec::with_capacity(words.len());
    // The last word of digits, kept so that a long number is not tested again at each of its digits.
    let mut figure = usize::MAX;
    for word in words {
        // A point or comma joins only when digits are on both sides of it.
        let digits = is_digits(&word.surface);
        if digits {
            if let Some(last) = out.len().checked_sub(1).filter(|&l| out[l].end == word.start) {
                if last == figure {
                    extend(&mut out[last], &word);
                    continue;
                }
                if matches!(out[last].surface.as_str(), "," | "." | "，" | "．")
                    && last > 0
                    && last - 1 == figure
                    && out[last - 1].end == out[last].start
                {
                    out.pop();
                    extend(&mut out[last - 1], &word);
                    continue;
                }
            }
        }
        out.push(word);
        if digits {
            figure = out.len() - 1;
        }
    }

    for word in &mut out {
        if word.end - word.start != word.surface.len() {
            word.surface = input[word.start..word.end].into();
            word.base.clone_from(&word.surface);
        }
    }

    // From the end, so that each word is looked at with what follows it already cut. The list is made anew rather than
    // cut in place, which would move all the words after each cut.
    if out
        .iter()
        .any(|w| either_of(&w.surface).is_some() || (w.pos == "名詞-固有名詞" && counted_name(&w.surface).is_some()))
    {
        let mut turned: Vec<Word<'m>> = Vec::with_capacity(out.len());
        while let Some(word) = out.pop() {
            let follows = turned.last().map_or("", |w| w.surface.as_str());
            if let Some((a, b)) = either_of(&word.surface) {
                turned.extend(cut(&word, &[a, "、", b]).into_iter().rev());
            } else if let Some((number, counter)) =
                counted_name(&word.surface).filter(|_| word.pos == "名詞-固有名詞" && !addressed(follows))
            {
                let mut pieces = cut(&word, &[number, counter]);
                pieces[0].pos = "名詞-数詞";
                pieces[1].pos = "接尾辞-名詞的";
                turned.extend(pieces.into_iter().rev());
            } else {
                turned.push(word);
            }
        }
        turned.reverse();
        out = turned;
    }
    for i in 1..out.len() {
        if matches!(out[i].surface.as_str(), "○" | "◯")
            && out[i - 1].end == out[i].start
            && is_kanji_number(&out[i - 1].surface)
        {
            // Read as 〇; the surface goes back to what was typed below.
            out[i].surface = "〇".into();
            out[i].base = "〇".into();
        }
    }
    let mut out = join_positional(input, out);

    let mut i = 0;
    while i < out.len() {
        read_at(&mut out, &mut i);
        i += 1;
    }
    for word in &mut out {
        let typed = &input[word.start..word.end];
        if word.surface != typed {
            word.surface = typed.into();
        }
    }
    out
}

/// The end of the run of kanji numbers, side by side, that starts at `start`, and what the run says.
fn kanji_run(words: &[Word], start: usize) -> (usize, String) {
    let mut end = start + 1;
    let mut written = words[start].surface.clone();
    while end < words.len() && words[end].start == words[end - 1].end && is_kanji_number(&words[end].surface) {
        written.push_str(&words[end].surface);
        end += 1;
    }
    (end, written)
}

/// 二〇二六 and 一九九五 are written figure by figure, like digits: each such run becomes one word. The list is made anew,
/// so that a text of many numbers is gone through once.
fn join_positional<'m>(input: &str, words: Vec<Word<'m>>) -> Vec<Word<'m>> {
    let mut out: Vec<Word<'m>> = Vec::with_capacity(words.len());
    let mut i = 0;
    while i < words.len() {
        if !is_kanji_number(&words[i].surface) {
            out.push(words[i].clone());
            i += 1;
            continue;
        }
        let (end, written) = kanji_run(&words, i);
        if end - i > 1 && positional(&written, words.get(end).map(|w| w.surface.as_str())) {
            let mut one = words[i].clone();
            for next in &words[i + 1..end] {
                extend(&mut one, next);
            }
            // The surface keeps 〇 where ○ was typed until the number has been read.
            one.base = input[one.start..one.end].into();
            one.surface = written;
            out.push(one);
        } else {
            out.extend_from_slice(&words[i..end]);
        }
        i = end;
    }
    out
}

/// Reads the number that starts at word `*i`, if one does, and leaves `*i` at its last word.
fn read_at(out: &mut [Word], i: &mut usize) {
    let start = *i;
    // 日 after a day of the week is ビ: 木曜日.
    if out[start].surface == "日" && start > 0 && out[start - 1].surface.ends_with('曜') {
        out[start].reading = "ビ".into();
    }
    let mut in_digits = is_digits(&out[start].surface);
    // 何 before a counter is なん, and changes it as さん does: 何本 is なんぼん.
    if out[start].surface == "何" {
        if start + 1 < out.len() && out[start + 1].start == out[start].end && is_counter(&out[start + 1].surface) {
            out[start].reading = "ナン".into();
            let next = &mut out[start + 1];
            next.counted = true;
            if next.surface == "日" {
                next.reading = "ニチ".into();
            } else if let Some(form) = counter_of(&next.surface) {
                join(&mut String::from("ナン"), 3.0, next, &form);
            }
        }
        return;
    }
    if !in_digits && !is_kanji_number(&out[start].surface) {
        return;
    }
    let (end, mut written) = if in_digits { (start + 1, out[start].surface.clone()) } else { kanji_run(out, start) };
    // A run written figure by figure is one word by now, and is read as the same digits would be.
    if !in_digits && positional(&written, out.get(end).map(|w| w.surface.as_str())) {
        written = written.chars().filter_map(digit_of).map(|d| char::from(b'0' + d as u8)).collect();
        in_digits = true;
    }
    let surface_at = |at: usize| out.get(at).map_or("", |w| w.surface.as_str());
    let after = format!("{}{}", surface_at(end), surface_at(end + 1));
    // A room's number is said figure by figure, with マル for nought: 三〇五号室.
    let mut readings: Vec<String> = if in_digits && written.chars().count() > 2 && after.starts_with("号室") {
        vec![spell(&written).replace("ゼロ", "マル")]
    } else if in_digits {
        vec![read_digits(&written)]
    } else {
        let each = read_kanji(&written);
        let mut at = 0;
        out[start..end]
            .iter()
            .map(|word| {
                let from = at.min(each.len());
                at += word.surface.chars().count();
                each[from..at.min(each.len())].concat()
            })
            .collect()
    };
    let value = number_value(&written);
    let counter = (end < out.len() && out[end].start == out[end - 1].end).then_some(end);
    if let Some(c) = counter.filter(|&c| is_counter(&out[c].surface)) {
        out[c].counted = true;
    }
    let tail = readings.len() - 1;
    let surface = counter.map_or(String::new(), |c| out[c].surface.clone());
    let then = out.get(end + 1).map_or_else(String::new, |w| w.surface.clone());
    let then = then.as_str();
    let in_order = |readings: &[String], first: &str| -> Vec<String> {
        (0..readings.len()).map(|n| if n == 0 { first.into() } else { String::new() }).collect()
    };
    match counter {
        Some(c) if surface == "日" || surface == "日間" => {
            let month = start > 0 && out[start - 1].surface == "月";
            let old = if value == 1.0 && month && surface == "日" { Some("ツイタ") } else { day(value) };
            let days = if surface == "日間" { "カン" } else { "" };
            if let Some(old) = old {
                readings = in_order(&readings, old);
                out[c].reading = if value == 1.0 { "チ".into() } else { format!("カ{days}") };
            } else {
                // 十四日 and 二十四日 end in よっか; the others end in にち.
                let fourth = value == 14.0 || value == 24.0;
                if fourth {
                    replace_end(&mut readings[tail], "ヨン", "ヨッ");
                }
                if value % 10.0 == 7.0 {
                    replace_end(&mut readings[tail], "ナナ", "シチ");
                }
                if value % 10.0 == 9.0 {
                    replace_end(&mut readings[tail], "キュウ", "ク");
                }
                out[c].reading = format!("{}{days}", if fourth { "カ" } else { "ニチ" });
            }
        }
        Some(c) if surface == "人" && (value == 1.0 || value == 2.0) && then != "者" => {
            readings = vec![if value == 1.0 { "ヒト" } else { "フタ" }.into()];
            out[c].reading = "リ".into();
        }
        Some(_) if (surface == "つ" && (1.0..=9.0).contains(&value)) || (surface == "切れ" && value <= 2.0) => {
            let thing = (value >= 0.0 && value.fract() == 0.0).then(|| THINGS.get(value as usize)).flatten();
            readings = vec![thing.copied().unwrap_or("").into()];
        }
        Some(c) if (surface == "歳" || surface == "才") && value == 20.0 => {
            readings = in_order(&readings, "ハタ");
            out[c].reading = "チ".into();
        }
        Some(c) => {
            if let Some(form) = counter_of(&surface) {
                join(&mut readings[tail], value, &mut out[c], &form);
                // 3分の2 is さんぶんのに, a part and no minute.
                if surface == "分" && then == "の" && is_number(out.get(end + 2).map_or("", |w| w.surface.as_str())) {
                    replace_end(&mut readings[tail], "ッ", "ジュウ");
                    out[c].reading = "ブン".into();
                }
            }
        }
        None => {}
    }
    for (n, word) in out[start..end].iter_mut().enumerate() {
        word.reading = readings.get(n).cloned().unwrap_or_default();
    }
    *i = end - 1;
}
