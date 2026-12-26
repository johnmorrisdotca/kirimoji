//! The one place where the everyday reading is chosen over the one the dictionary gives. UniDic reads formally (私 as
//! わたくし) and gives a word the same neighbours whichever way it is read, so the costs of its neighbours cannot decide
//! there. Borders never change. The tables are those of `src/everyday.ts`.

use std::sync::OnceLock;

use crate::long::{listed, one_of};
use crate::split::byte_offsets;
use crate::unicode::{is_han, is_katakana};
use crate::word::{Held, Word};

// A word, the reading the dictionary chose, and the one people say.
const SPOKEN: &[(&str, &str, &str)] = &[
    ("私", "ワタクシ", "ワタシ"),
    ("日本", "ニッポン", "ニホン"),
    ("明日", "アス", "アシタ"),
    ("明後日", "ミョウゴニチ", "アサッテ"),
    ("今日", "コンニチ", "キョウ"),
    ("他", "タ", "ホカ"),
    ("抱く", "イダク", "ダク"),
    ("志", "ココロ", "ココロザシ"),
    ("表せ", "ヒョウセ", "アラワセ"),
    ("有れ", "ハベレ", "アレ"),
    ("臭う", "クソウ", "ニオウ"),
    ("易し", "ヤスシ", "ヤサシ"),
    ("不味", "フミ", "マズ"),
    ("清め", "スメ", "キヨメ"),
    ("数多", "スウタ", "アマタ"),
    ("一重", "イチエ", "ヒトエ"),
    ("瞬い", "シバタタイ", "マタタイ"),
    ("出せ", "デセ", "ダセ"),
    ("富士山", "フジヤマ", "フジサン"),
    ("白髪", "ハクハツ", "シラガ"),
    ("何人", "ナニジン", "ナンニン"),
    ("何時", "ナンドキ", "ナンジ"),
];
// Words that are voiced after another word in a compound, and not where they stand on their own.
const ALONE: &[(&str, &str, &str)] = &[
    ("箱", "バコ", "ハコ"),
    ("橋", "バシ", "ハシ"),
    ("川", "ガワ", "カワ"),
    ("紙", "ガミ", "カミ"),
    ("口", "グチ", "クチ"),
    ("所", "ドコロ", "トコロ"),
    ("時", "ドキ", "トキ"),
    ("頃", "ゴロ", "コロ"),
    ("鼻", "バナ", "ハナ"),
    ("戸", "ド", "ト"),
    ("手", "デ", "テ"),
    ("心", "ゴコロ", "ココロ"),
    ("城", "ジョウ", "シロ"),
];
// A verb in 〜い before だ or で belongs to a verb in 〜ぐ.
const GA_ROW: &[(&str, &str, &str)] =
    &[("担い", "ニナイ", "カツイ"), ("研い", "ミガイ", "トイ"), ("剥い", "ムイ", "ハイ")];
// Adjectives that are one kanji before すぎる and そう.
const ADJECTIVES: &[(&str, &str, &str)] = &[("熱", "ネツ", "アツ"), ("苦", "ク", "ニガ"), ("美味", "ビミ", "ウマ")];
// Words said another way only together: 一昨日 is おととい.
const TOGETHER: &[(&str, &str, &str, &str)] = &[
    ("一昨", "日", "オトト", "イ"),
    ("一昨", "年", "オトト", "シ"),
    ("他人", "事", "ヒト", "ゴト"),
    ("この", "間", "コノ", "アイダ"),
    ("一", "晩", "ヒト", "バン"),
    ("意気", "地", "イク", "ジ"),
    ("綿", "菓子", "ワタ", "ガシ"),
    ("数", "多", "アマ", "タ"),
    ("清水", "寺", "キヨミズ", "デラ"),
    ("浅草", "寺", "センソウ", "ジ"),
    ("嵐", "山", "アラシ", "ヤマ"),
    ("上京", "区", "カミギョウ", "ク"),
    ("中京", "区", "ナカギョウ", "ク"),
    ("下京", "区", "シモギョウ", "ク"),
    ("古", "米", "コ", "マイ"),
    ("米", "油", "コメ", "アブラ"),
    ("神", "様", "カミ", "サマ"),
    ("神", "さま", "カミ", "サマ"),
    ("今", "年度", "コン", "ネンド"),
    ("数", "日", "スウ", "ジツ"),
    ("上", "半期", "カミ", "ハンキ"),
    ("町", "議会", "チョウ", "ギカイ"),
    ("村", "議会", "ソン", "ギカイ"),
    ("町", "村", "チョウ", "ソン"),
    ("単行", "本", "タンコウ", "ボン"),
    ("米", "子", "ヨナ", "ゴ"),
    ("子", "城", "ゴ", "ジョウ"),
    ("淡路", "島", "アワジ", "シマ"),
    ("屋久", "島", "ヤク", "シマ"),
    ("佐渡", "島", "サド", "シマ"),
    ("直", "島", "ナオ", "シマ"),
    ("桜", "島", "サクラ", "ジマ"),
    ("宮", "島", "ミヤ", "ジマ"),
    ("石垣", "島", "イシガキ", "ジマ"),
    ("宮古", "島", "ミヤコ", "ジマ"),
    ("久米", "島", "クメ", "ジマ"),
    ("西表", "島", "イリオモテ", "ジマ"),
    ("与那国", "島", "ヨナグニ", "ジマ"),
    ("波照間", "島", "ハテルマ", "ジマ"),
    ("八丈", "島", "ハチジョウ", "ジマ"),
    ("三宅", "島", "ミヤケ", "ジマ"),
    ("軍艦", "島", "グンカン", "ジマ"),
    ("父", "島", "チチ", "ジマ"),
    ("母", "島", "ハハ", "ジマ"),
    ("硫黄", "島", "イオウ", "トウ"),
    ("利尻", "島", "リシリ", "トウ"),
    ("礼文", "島", "レブン", "トウ"),
    ("択捉", "島", "エトロフ", "トウ"),
    ("国後", "島", "クナシリ", "トウ"),
    ("色丹", "島", "シコタン", "トウ"),
];
// The on readings of kanji that make a new word of two, such as 既読 きどく.
const ON: &str = "既キ 未ミ 再サイ 読ドク 書ショ 出シュツ 入ニュウ 送ソウ 消ショウ 選セン 投トウ 追ツイ 返ヘン 着チャク 発ハツ 買バイ 売バイ 聞ブン 開カイ 閉ヘイ";
const POINTED: &str = "こちら そちら あちら どちら この その あの どの";
const PEOPLE: &str = "係 女 男 担当 受付 外国 お連れ 近所 地元";
const CROWDED: &str = "電車 バス 車内 店内 道 道路 車両 地下鉄 高速";
const THROUGHOUT: &str = "世界 今日 一晩 一生 体 身体 部屋 家 町 街 村 国 日本 学校 世間";
const DOERS: &str =
    "管理 料理 世話 商売 通行 代理 弁護 保証 使用 差出 受取 立会 案内 相続 支配 発起 当事 請負 奉公 苦労 病 悪 証 被告";
const COUNTRIES: &str = "米国 中国 韓国 北朝鮮 台湾 ロシア ウクライナ 欧州 英国 フランス ドイツ イタリア カナダ メキシコ オーストラリア インド イラン イラク イスラエル キューバ トルコ ブラジル フィリピン ベトナム 英米";
const RICE_NOUNS: &str = "相場 価 価格 騒動 作り 作付 不足 農家 生産 消費 粒 びつ 俵 蔵 飯 油 酢 ぬか 糠 麹 こうじ 袋 代 穀 麦 料理 酒 菓子 離れ 余り 問屋 商 高騰 流通 在庫 味噌 屋 券 中心 大好き 産地 栽培 生産量 食 取引 どころ 収穫 輸入 輸出 作 自給";
const DEEPLY: &str = "注意 欲 興味 疑い 情け 遠慮 用心 慎み 印象 感慨 意味";
const NATIONS: &str = "米英仏独露韓中伊豪加印蘭日朝欧ロ台";
const NAN_BEFORE: &str = "だ で の と です でし だろ でしょ じゃ な なん なら て って 十 百 千 万 億 度 曜 番 名 倍 社 校 件 種 秒 週 通 組 丁目 キロ メートル センチ グラム パーセント ページ ドル カ ヵ ヶ";

// The first character of every word that a rule below changes or starts from.
const CARED: &str = "会韓仏印台米辛金深通不沿強物大山下恋家込何中人者入行今群額方市身体角最弾お腹小寒明開止声顔風朝間喧化時頃電好空日汁既未再";

/// A clue looked for close to a word: any of these texts.
#[derive(Clone, Copy)]
enum Clue {
    Hour,
    Metals,
    MetalThings,
    Brow,
    Buys,
    America,
    Rice,
    Weather,
    Instrument,
    Taste,
    Passed,
}

impl Clue {
    fn texts(self) -> &'static [&'static str] {
        match self {
            Self::Hour => &["まで", "時間", "開", "閉"],
            Self::Metals => &["鉄", "銀", "銅", "貴"],
            Self::MetalThings => &["延べ", "指輪", "メダル", "像", "塊"],
            Self::Brow => &["傷", "汗", "前髪", "熱", "こぶ", "しわ", "皺", "さす", "撫", "なで"],
            Self::Buys => &["買", "仕入れ"],
            Self::America => &[
                "政府",
                "大統領",
                "政権",
                "議会",
                "首脳",
                "高官",
                "長官",
                "国防",
                "国務",
                "ホワイトハウス",
                "ワシントン",
                "トランプ",
                "バイデン",
                "中国",
                "ロシア",
                "北朝鮮",
                "イラン",
                "イスラエル",
                "ウクライナ",
                "欧州",
                "台湾",
                "関税",
                "制裁",
                "協議",
                "会談",
                "首相",
                "外相",
                "外交",
                "軍",
                "合意",
                "交渉",
                "声明",
                "表明",
                "批判",
                "反発",
                "発表",
                "利上げ",
                "利下げ",
                "金利",
                "株価",
                "安保",
                "安全保障",
                "同盟",
                "核",
            ],
            Self::Rice => &[
                "炊",
                "研",
                "食べ",
                "主食",
                "飯",
                "稲",
                "水田",
                "作付",
                "作柄",
                "作っ",
                "作る",
                "収穫",
                "栽培",
                "精米",
                "玄米",
                "白米",
                "新米",
                "おいし",
                "美味",
                "酒",
                "餅",
                "麦",
                "野菜",
                "粒",
                "俵",
                "味噌",
                "農",
                "価格",
                "値",
                "高騰",
                "備蓄",
                "品薄",
                "不足",
                "銘柄",
                "キロ",
            ],
            Self::Weather => {
                &["南下", "寒波", "上空", "流れ込", "予報", "気圧", "大陸", "列島", "北極", "冬型", "寒気が強"]
            }
            Self::Instrument => {
                &["ピアノ", "ギター", "バイオリン", "ヴァイオリン", "オルガン", "楽器", "三味線", "ベース"]
            }
            Self::Taste => &[
                "食",
                "料理",
                "味",
                "カレー",
                "唐辛子",
                "胡椒",
                "スパイ",
                "ラーメン",
                "鍋",
                "口",
                "舌",
                "酒",
                "塩",
                "スープ",
                "わさび",
                "キムチ",
                "麻婆",
                "大根",
            ],
            Self::Passed => &["試験", "審査", "予選", "法案", "選考", "合格", "検査", "企画", "前を", "道を", "中を"],
        }
    }

    /// The length in bytes of the match at the start of `text`.
    fn at(self, text: &str) -> Option<usize> {
        if let Some(found) = self.texts().iter().find(|one| text.starts_with(**one)) {
            return Some(found.len());
        }
        // A measure of rice: 二合.
        if matches!(self, Self::Rice) {
            let mut chars = text.chars();
            let count = chars.next()?;
            if (count.is_ascii_digit() || ('０'..='９').contains(&count) || "一二三四五".contains(count))
                && chars.next() == Some('合')
            {
                return Some(count.len_utf8() + '合'.len_utf8());
            }
        }
        None
    }
}

// How many UTF-16 units each side of a word a clue may stand.
const NEAR: usize = 100;

/// Where a clue stands, and how many of those places have been passed.
type Places = (Vec<(usize, usize)>, usize);

/// Each clue is looked for once in the whole text, and each place in it passed over once. Places are in UTF-16 units.
struct Clues<'a> {
    input: &'a str,
    /// The byte offset of each UTF-16 unit, made at the first clue asked for.
    offsets: Vec<usize>,
    found: [Option<Places>; 11],
}

impl<'a> Clues<'a> {
    fn new(input: &'a str) -> Self {
        Self { input, offsets: Vec::new(), found: Default::default() }
    }

    fn unit(&mut self, byte: usize) -> usize {
        if self.offsets.is_empty() {
            self.offsets = byte_offsets(self.input);
        }
        self.offsets.partition_point(|&b| b < byte)
    }

    fn find(&mut self, clue: Clue, from: usize, to: usize) -> bool {
        let input = self.input;
        let (places, next) = self.found[clue as usize].get_or_insert_with(|| {
            let mut places = Vec::new();
            let (mut byte, mut unit) = (0, 0);
            // One bit for each first character a clue may have: most places are passed without comparing any text.
            let bit = |c: char| 1u64 << ((c as u32).wrapping_mul(0x9e37_79b1) >> 26);
            let mut starts = clue.texts().iter().filter_map(|one| one.chars().next()).fold(0, |all, c| all | bit(c));
            if matches!(clue, Clue::Rice) {
                starts |= "0123456789０１２３４５６７８９一二三四五".chars().fold(0, |all, c| all | bit(c));
            }
            while let Some(c) = input[byte..].chars().next() {
                let size = if starts & bit(c) == 0 { 0 } else { clue.at(&input[byte..]).unwrap_or(0) };
                if size == 0 {
                    byte += c.len_utf8();
                    unit += c.len_utf16();
                } else {
                    let length = input[byte..byte + size].encode_utf16().count();
                    places.push((unit, unit + length));
                    byte += size;
                    unit += length;
                }
            }
            (places, 0)
        });
        while places.get(*next).is_some_and(|place| place.0 < from) {
            *next += 1;
        }
        places.get(*next).is_some_and(|place| place.1 <= to)
    }

    fn around(&mut self, clue: Clue, at: usize) -> bool {
        let at = self.unit(at);
        self.find(clue, at.saturating_sub(NEAR), at + NEAR)
    }

    fn before(&mut self, clue: Clue, at: usize) -> bool {
        let at = self.unit(at);
        self.find(clue, at.saturating_sub(NEAR), at)
    }
}

fn say(word: &mut Word, reading: impl Into<String>) {
    word.reading = reading.into();
    word.apart.clear();
}

/// The reading with its first characters, as many as given, set aside for `head`.
fn with_head(head: &str, reading: &str, drop: usize) -> String {
    let mut out = String::from(head);
    out.extend(reading.chars().skip(drop));
    out
}

/// Whether a text starts with one of the words of a list set apart by spaces.
fn begins(list: &str, text: &str) -> bool {
    list.split(' ').any(|one| text.starts_with(one))
}

fn begins_any(text: &str, list: &[&str]) -> bool {
    list.iter().any(|one| text.starts_with(one))
}

fn katakana_word(text: &str, least: usize) -> bool {
    text.chars().count() >= least && text.chars().all(|c| is_katakana(c) || c == 'ー')
}

/// Two short names the dictionary has as one word, such as 日韓.
fn pair_of_names(surface: &str) -> bool {
    let mut chars = surface.chars();
    matches!((chars.next(), chars.next(), chars.next()), (Some(a), Some(b), None)
        if "日米中".contains(a) && "米中韓英仏独露豪印台朝加伊欧".contains(b))
}

fn named(surface: &str) -> bool {
    one_of(NATIONS, surface) || pair_of_names(surface) || listed(COUNTRIES, surface)
}

/// Nouns of kanji alone, two or more: they make one word with 金, 者 and 物.
fn kanji_noun(text: &str) -> bool {
    text.chars().count() >= 2 && text.chars().all(|c| is_han(c) || c == '々')
}

/// A word of time does not.
fn timely(text: &str) -> bool {
    let mut chars = text.chars();
    let two = matches!((chars.next(), chars.next(), chars.next()), (Some(a), Some(b), None)
        if "毎今昨先来".contains(a) && !matches!(b, '\n' | '\r' | '\u{2028}' | '\u{2029}'));
    two || listed("明日 午前 午後 最近 現在 当時 一方 結局", text)
}

fn compounding(text: &str) -> bool {
    !text.is_empty()
        && text.chars().all(|c| is_han(c) || is_katakana(c) || c.is_ascii_alphabetic() || c == '々' || c == 'ー')
}

/// The surface of the word at a place, or nothing.
fn surface_of<'a>(words: &'a [Word], at: Option<usize>) -> &'a str {
    at.and_then(|at| words.get(at)).map_or("", |w| w.surface.as_str())
}

/// Whether the 米 at word `i` is America (true) or rice (false); `None` to leave it as the dictionary reads it.
/// `rice_near` says whether talk of rice close by counts.
fn is_america(words: &[Word], i: usize, clues: &mut Clues, rice_near: bool) -> Option<bool> {
    let word = &words[i];
    let before = i.checked_sub(1).map(|n| &words[n]).filter(|w| w.end == word.start);
    let after = words.get(i + 1).filter(|w| w.start == word.end);
    let last = before.map_or("", |w| w.surface.as_str());
    let next = after.map_or("", |w| w.surface.as_str());
    let far = surface_of(words, i.checked_sub(2));
    let then = surface_of(words, Some(i + 2));
    if last == "お" {
        return Some(false);
    }
    if last == "古" {
        return None;
    }
    if named(last) || listed("対 訪 反 親 在 駐", last) {
        return Some(true);
    }
    if (last == "・" || last == "と") && named(far) && next != "を" {
        return Some(true);
    }
    if (next == "・" || next == "と") && named(then) {
        return Some(true);
    }
    if (last == "（" || last == "(") && (next == "）" || next == ")") {
        return Some(true);
    }
    // 仁多米 and 備蓄米 are rice the dictionary reads already; 一方米政府 is not.
    if let Some(before) = before {
        if begins_any(before.pos, &["名詞-普通", "名詞-固有", "接尾辞"])
            && !listed("一方 同日 現在 今回 当時 年 月 日 億 万 兆", last)
        {
            return (listed(RICE_NOUNS, next) && word.reading == "ベイ").then_some(false);
        }
    }
    if let Some(after) = after {
        if listed(RICE_NOUNS, next) {
            return Some(false);
        }
        if after.pos == "名詞-数詞" {
            return Some(begins("紙 社 州 大 機関 都市 軍", then));
        }
        if begins_any(after.pos, &["名詞", "接頭辞"]) || listed("中 側 系 産 製 船 軍 艦 機 兵 紙 誌 社 国 「 『", next)
        {
            return Some(true);
        }
    }
    // おいしい米, とれた米 and 日本の米 are rice.
    if let Some(before) = before {
        if begins_any(before.pos, &["形容詞", "助動詞", "動詞", "連体詞"]) || last == "の" {
            return Some(false);
        }
    }
    if next == "を" {
        return Some(begins("訪 批判 非難 けん制 牽制 念頭 刺激", then));
    }
    let start = word.start;
    let country = clues.around(Clue::America, start);
    let grain = rice_near && clues.around(Clue::Rice, start);
    Some(country && !grain)
}

// Words that are voiced after these: 期待通り どおり, 夫婦喧嘩 げんか. The last flag says the word may go on.
const VOICED: [(&str, &str, bool, &str, &str); 7] = [
    ("期待 予定 予想 言葉 希望 指示 計画 定刻 例年 文字 額面", "通り", false, "トオ", "ドオ"),
    ("夫婦 親子 兄弟 口", "喧嘩", false, "ケン", "ゲン"),
    ("雪", "化粧", false, "ケ", "ゲ"),
    ("夕暮れ 食事 昼 会社 通勤", "時", false, "トキ", "ドキ"),
    ("時 昼 年 月 日", "頃", false, "コロ", "ゴロ"),
    ("長", "電話", true, "デ", "デ"),
    ("冒険 勉強 話 お洒落 酒 女 男 子供", "好き", true, "ス", "ズ"),
];

fn cared(c: char) -> bool {
    static FIRSTS: OnceLock<Vec<char>> = OnceLock::new();
    let firsts = FIRSTS.get_or_init(|| {
        let tables = [SPOKEN, ALONE, GA_ROW, ADJECTIVES];
        let mut all: Vec<char> = tables
            .iter()
            .flat_map(|table| table.iter().map(|row| row.0))
            .chain(TOGETHER.iter().map(|row| row.0))
            .chain(["母", "父", "兄", "姉", "川", "橋", "寺"])
            .filter_map(|word| word.chars().next())
            .chain(CARED.chars())
            .collect();
        all.sort_unstable();
        all.dedup();
        all
    });
    firsts.binary_search(&c).is_ok()
}

fn lookup(table: &'static [(&str, &str, &str)], surface: &str) -> Option<(&'static str, &'static str)> {
    table.iter().find(|row| row.0 == surface).map(|row| (row.1, row.2))
}

fn on_reading(c: &str) -> Option<&'static str> {
    ON.split(' ').find_map(|pair| pair.strip_prefix(c).filter(|_| c.chars().count() == 1))
}

/// Puts the everyday reading on the words of one text.
pub(crate) fn everyday<'m>(input: &str, mut words: Vec<Word<'m>>) -> Vec<Word<'m>> {
    let mut clues = Clues::new(input);
    for i in 0..words.len() {
        if !words[i].surface.chars().next().is_some_and(cared) {
            continue;
        }
        rules(&mut words, i, &mut clues);
    }
    words
}

fn rules(words: &mut [Word], i: usize, clues: &mut Clues) {
    let start = words[i].start;
    let before = i.checked_sub(1).filter(|&n| words[n].end == start);
    let after = Some(i + 1).filter(|&n| n < words.len() && words[n].start == words[i].end);
    let second = Some(i + 2).filter(|&n| n < words.len());
    let surface = Held::new(&words[i].surface);
    let surface = &*surface;
    // The reading as the rules found it: what a rule says is not read again by those that ask for this.
    let reading = Held::new(&words[i].reading);
    let reading = &*reading;
    let next = Held::new(surface_of(words, after));
    let next = &*next;
    let last = Held::new(surface_of(words, before));
    let last = &*last;
    let far = Held::new(surface_of(words, i.checked_sub(2)));
    let far = &*far;
    let then = Held::new(surface_of(words, second));
    let then = &*then;
    let before_pos = before.map(|n| words[n].pos);
    let after_pos = after.map(|n| words[n].pos);
    let before_is = |list: &[&str]| before_pos.is_some_and(|pos| begins_any(pos, list));

    let usual = lookup(SPOKEN, surface);
    // その他 is そのた, and 今日では こんにちでは.
    let kept = (surface == "他" && last == "その") || (surface == "今日" && next == "で" && then == "は");
    if let Some((from, to)) = usual {
        if reading == from && !kept {
            say(&mut words[i], to);
        }
    }
    // 何時も and 何時か are いつも and いつか; 何時まで and 何時ですか ask the hour.
    if surface == "何時" {
        if next == "も" || next == "か" {
            say(&mut words[i], "イツ");
        } else if listed("まで です ごろ 頃", next) || (next == "から" && clues.around(Clue::Hour, start)) {
            say(&mut words[i], "ナンジ");
        }
    }
    // Said voiced after any noun: 時間通り どおり, 睡眠不足 ぶそく, 我慢強い づよい, 通り沿い ぞい.
    if before_is(&["名詞"]) && !words[i].counted {
        if surface == "通り" && reading == "トオリ" {
            say(&mut words[i], "ドオリ");
        }
        if surface == "不足" && reading == "フソク" {
            say(&mut words[i], "ブソク");
        }
        if surface == "沿い" && reading == "ソイ" {
            say(&mut words[i], "ゾイ");
        }
        if surface.starts_with('強') && reading.starts_with("ツヨ") {
            say(&mut words[i], with_head("ヅ", reading, 1));
        }
    }
    if surface == "物" && reading == "ブツ" && listed("洗濯 忘れ 落とし 贈り 乗り 漬け", last) {
        say(&mut words[i], "モノ");
    }
    // 大怪我 and 大掃除 are おお.
    if surface == "大" && reading == "ダイ" && begins("怪我 掃除 喧嘩 騒ぎ 雨 声 勢", next) {
        say(&mut words[i], "オオ");
    }
    // 富士山 and エベレスト山 are さん.
    if surface == "山" && reading == "ヤマ" && (last == "富士" || katakana_word(last, 3)) {
        say(&mut words[i], "サン");
    }
    if surface == "下" && reading == "カ" && last.ends_with('番') {
        say(&mut words[i], "シタ");
    }
    if surface == "恋" && reading == "コ" {
        say(&mut words[i], "コイ");
    }
    // 溶かし込む and 縫い込む are こむ.
    if surface.starts_with('込') && reading.starts_with('ゴ') && before_is(&["動詞"]) {
        say(&mut words[i], with_head("コ", reading, 1));
    }
    if surface == "家" && last == "お" && (reading == "イエ" || reading == "カ") {
        say(&mut words[i], "ウチ");
    }

    if let Some((from, to)) = lookup(GA_ROW, surface) {
        if reading == from && begins("だ で", next) {
            say(&mut words[i], to);
        }
    }
    if let Some((from, to)) = lookup(ADJECTIVES, surface) {
        if reading == from && begins("すぎ 過ぎ そう", next) {
            say(&mut words[i], to);
        }
    }
    // らちが明かない is あかない.
    if surface == "明か" && next == "ない" {
        say(&mut words[i], "アカ");
    }
    // 開けられる is あける; 道が開けた is ひらける.
    if surface.starts_with("開け") && reading.starts_with("ヒラケ") && last != "が" {
        say(&mut words[i], with_head("ア", reading, 2));
    }
    // 一つ下 is した.
    if surface == "下" && reading == "モト" && last == "つ" {
        say(&mut words[i], "シタ");
    }
    // 雨が止めば is やめば, from 止む.
    if surface == "止め" && next == "ば" {
        say(&mut words[i], "ヤメ");
    }
    let free = !before_is(&["名詞"]);
    if surface == "声" && reading == "セイ" && free {
        say(&mut words[i], "コエ");
    }
    if surface == "顔" && reading == "ガン" && free {
        say(&mut words[i], "カオ");
    }
    // 風 on its own is the wind, かぜ; こんな風に is ふう.
    if surface == "風"
        && reading == "フウ"
        && (before.is_none() || before_is(&["助詞", "補助記号"]))
        && !(next == "に" && listed("な の いう", last))
    {
        say(&mut words[i], "カゼ");
    }
    // A dynasty after its name is ちょう.
    if surface == "朝" && reading == "アサ" && before.is_some() && katakana_word(last, 1) {
        say(&mut words[i], "チョウ");
    }
    if surface == "間" && (reading == "マ" || reading == "アイダ") {
        if next == "も" {
            say(&mut words[i], "マ");
        } else if before_is(&["動詞"]) && listed("に 、 は", next) {
            say(&mut words[i], "アイダ");
        }
    }
    // 辛い food is からい; a hard time is つらい.
    if surface.starts_with('辛') && begins("ツラ カラ", reading) {
        let head = if clues.around(Clue::Taste, start) { "カラ" } else { "ツラ" };
        say(&mut words[i], with_head(head, reading, 2));
    }
    // 金 alone is money, かね; the metal is きん, and きむ only somebody's name.
    if surface == "金" && listed("キム キン カネ", reading) && !listed("さん 氏 君", next) {
        let metal = if next == "は" {
            clues.around(Clue::Metals, start)
        } else {
            next == "の" && clues.around(Clue::MetalThings, start)
        };
        say(&mut words[i], if metal { "キン" } else { "カネ" });
    }

    // 保険金 is きん, 子会社 がいしゃ, 有力者 しゃ and 水産物 ぶつ.
    if before_is(&["名詞", "形状詞"]) && !timely(last) {
        if kanji_noun(last) {
            if surface == "金" && words[i].reading == "カネ" {
                say(&mut words[i], "キン");
            }
            if surface == "者" && reading == "モノ" && listed("有力 健常 優秀 適任", last) {
                say(&mut words[i], "シャ");
            }
            let made = ["産", "造", "合", "添加", "出版", "記念"].iter().any(|end| last.ends_with(end));
            if surface == "物" && reading == "モノ" && made && last != "土産" {
                say(&mut words[i], "ブツ");
            }
        }
        if surface == "会社"
            && reading == "カイシャ"
            && !before_pos.is_some_and(|pos| pos.ends_with("数詞"))
            && compounding(last)
        {
            say(&mut words[i], "ガイシャ");
        }
    }

    // The short names of countries: 韓 is かん and 仏 ふつ, and 日ロ begins にち.
    if surface == "韓" && reading == "ハン" && !listed("さん 氏 君 くん ちゃん", next) {
        say(&mut words[i], "カン");
    }
    if surface == "仏" && reading == "ブツ" && before.is_some() && named(last) {
        say(&mut words[i], "フツ");
    }
    if surface == "日" && (next == "ロ" || (next == "・" && then == "ロ")) {
        say(&mut words[i], "ニチ");
    }
    if surface == "印" && reading == "シルシ" && listed("と や ・", last) && named(far) {
        say(&mut words[i], "イン");
    }
    if surface == "米印" && begins("両 関係 首脳 政府 間 外相 協定 原子力 貿易 合同 防衛", next)
    {
        say(&mut words[i], "ベイイン");
    }
    if surface == "台" && reading == "ダイ" && last == "米" {
        say(&mut words[i], "タイ");
    }

    // 仏 alone is a Buddha, ほとけ; it is France by what says 米 is America.
    if surface == "仏" && reading == "フツ" {
        let french = !listed("様 さま さん", next)
            && (listed("料理 菓子 酒 輸出 輸入", next) || is_america(words, i, clues, false) == Some(true));
        if !french {
            say(&mut words[i], "ホトケ");
        }
    }
    // 米子 is the city, unless somebody is called it.
    if surface == "米子" && reading == "ヨネコ" && !listed("さん ちゃん 氏 君 くん 様 さま 先生", next)
    {
        say(&mut words[i], "ヨナゴ");
    }

    if surface == "米" && (listed("ベイ コメ マイ", reading) || (reading == "ヨネ" && named(last))) {
        if let Some(is) = is_america(words, i, clues, true) {
            say(&mut words[i], if is { "ベイ" } else { "コメ" });
        }
    }

    let attached = before_is(&["名詞", "動詞", "形状詞", "接頭辞", "形容詞"]);
    if let Some((from, to)) = lookup(ALONE, surface) {
        if reading == from && !attached && !(surface == "城" && last == "子") {
            say(&mut words[i], to);
        }
    }
    for (first, after_it, goes_on, plain, sounded) in VOICED {
        let fits = if goes_on { surface.starts_with(after_it) } else { surface == after_it };
        if fits && before.is_some() && listed(first, last) {
            if let Some(rest) = reading.strip_prefix(plain) {
                say(&mut words[i], format!("{sounded}{rest}"));
            }
        }
    }
    if surface.starts_with('深') && reading.starts_with("ブカ") && !listed(DEEPLY, last) && !listed(DEEPLY, far) {
        say(&mut words[i], with_head("フ", reading, 1));
    }

    for &(one, two, first, rest) in TOGETHER {
        if let Some(after) = after {
            if surface == one && next == two {
                say(&mut words[i], first);
                say(&mut words[after], rest);
            }
        }
    }

    // In the family, 母さん is かあさん and 兄ちゃん にいちゃん, not はは and あに.
    let kin = match surface {
        "母" => Some("カア"),
        "父" => Some("トウ"),
        "兄" => Some("ニイ"),
        "姉" => Some("ネエ"),
        _ => None,
    };
    if let Some(kin) = kin.filter(|_| listed("さん ちゃん 様", next)) {
        say(&mut words[i], kin);
    }

    if surface == "何" && reading == "ナン" {
        if let Some(after) = after {
            if !words[after].counted && !begins(NAN_BEFORE, next) {
                say(&mut words[i], "ナニ");
            }
        }
    }
    // 何 at the end of what is said asks "what?": なに.
    if surface == "何" && reading == "ナン" && (after.is_none() || after_pos.is_some_and(|p| p.starts_with("補助記号")))
    {
        say(&mut words[i], "ナニ");
    }

    if let Some(before) = before {
        // 一日中 and 一年中, but 午前中 and 三日中.
        if surface == "中"
            && (reading == "チュウ" || reading == "ナカ")
            && (listed(THROUGHOUT, last) || (listed("日 年 晩", last) && far == "一"))
        {
            say(&mut words[i], "ジュウ");
            if last == "今日" {
                say(&mut words[before], "キョウ");
            }
        }
    }

    // 中国人 is じん, 料理人 にん; a number before 人 has had its say already.
    if surface == "人"
        && reading == "ニン"
        && before_is(&["名詞-"])
        && !words[i].counted
        && !listed(DOERS, last)
        && before_pos != Some("名詞-数詞")
        && last != "何"
    {
        say(&mut words[i], "ジン");
    }
    if surface == "者" && listed("人気 働き 怠け", last) {
        say(&mut words[i], "モノ");
    }

    // 気に入る is いる.
    if surface.starts_with('入') && reading.starts_with("ハイ") && last == "に" && far == "気" {
        say(&mut words[i], with_head("イ", reading, 2));
    }
    // 行った is いった; おこなった takes what is done: 調査を行った.
    if surface.starts_with("行っ") && reading == "オコナッ" && last != "を" && last != "が" {
        say(&mut words[i], "イッ");
    }
    if surface.starts_with("通っ") && reading == "カヨッ" && clues.before(Clue::Passed, start) {
        say(&mut words[i], "トオッ");
    }
    // 今 before a noun is こん only in the words the dictionary has whole.
    if surface == "今" && reading == "コン" && !begins("度 回 期 般 後 年度", next) {
        say(&mut words[i], "イマ");
    }
    if surface == "家" && reading == "カ" && (before.is_none() || last == "中" || before_is(&["助詞", "補助記号"]))
    {
        say(&mut words[i], "イエ");
    }
    if surface == "群" && reading == "グン" && last == "の" {
        say(&mut words[i], "ムレ");
    }
    if surface == "額" && reading == "ガク" && clues.around(Clue::Brow, start) {
        say(&mut words[i], "ヒタイ");
    }

    let tail = match surface {
        "川" => Some(("カワ", "ガワ")),
        "橋" => Some(("ハシ", "バシ")),
        "寺" => Some(("テラ", "ジ")),
        _ => None,
    };
    if let Some((from, to)) = tail {
        if before_pos == Some("名詞-固有名詞") && reading == from {
            say(&mut words[i], to);
        }
    }
    // 記念日 and 誕生日 are び; 買い物 is もの.
    if before_is(&["名詞-普通名詞"])
        && last.chars().count() > 1
        && surface == "日"
        && (reading == "ニチ" || reading == "ヒ")
        && !words[i].counted
    {
        say(&mut words[i], "ビ");
    }
    // けんちん汁 and 粕汁 are じる; 味噌汁 stays しる.
    if surface == "汁" && reading == "シル" && listed("けんちん 粕 かす のっぺい", last) {
        say(&mut words[i], "ジル");
    }
    if surface == "物" && reading == "ブツ" && before_is(&["動詞"]) {
        say(&mut words[i], "モノ");
    }

    // 方: ほう for a side or a choice (行った方がいい), かた for a person (あの方は).
    // 既読 and 未読 are read by their on readings.
    if listed("既 未 再", surface) {
        if let (Some(after), Some(one), Some(two)) = (after, on_reading(surface), on_reading(next)) {
            say(&mut words[i], one);
            say(&mut words[after], two);
        }
    }
    // 方 after a word that points at someone is かた, unless it points the way or compares: こちらの方へ, その方がいい.
    let whom = listed(POINTED, last) || (last == "の" && (listed(PEOPLE, far) || listed(POINTED, far)));
    if surface == "方" && (reading == "カタ" || reading == "ホウ") && whom {
        let way = next == "へ"
            || (next == "が" && !begins("来 いら お 参", then))
            || (next == "に" && begins("行 進 向 曲", then));
        say(&mut words[i], if way { "ホウ" } else { "カタ" });
        return;
    }
    // あっという間 and いつの間にか are ま; その間 あいだ.
    if surface == "間" && (reading == "アイダ" || reading == "マ") {
        if last == "いう" || last == "ぬ" || (last == "の" && far == "いつ") {
            say(&mut words[i], "マ");
        } else if last == "その" {
            say(&mut words[i], "アイダ");
        }
    }
    // A train or a road that empties is すく; a seat is あく.
    if surface.starts_with('空') && reading.starts_with('ア') && listed("が は", last) && listed(CROWDED, far) {
        say(&mut words[i], with_head("ス", reading, 1));
    }
    let second_base = second.map(|n| words[n].base.clone());
    let second_base = second_base.as_deref();
    // Cold air over a country is かんき.
    if surface == "寒気" && reading == "サムケ" && second_base != Some("する") && clues.around(Clue::Weather, start)
    {
        say(&mut words[i], "カンキ");
    }

    // 話し方 and 扱い方 are かた: how a thing is done.
    let stem = surface == "方"
        && before_is(&["動詞"])
        && before.is_some_and(|n| words[n].base != last)
        && !last.ends_with(['た', 'だ']);
    if stem {
        say(&mut words[i], "カタ");
    } else if surface == "方" && (reading == "カタ" || reading == "ホウ") && before.is_some() {
        let described = before_is(&["動詞", "形容詞", "助動詞"]) || last == "の";
        if described && listed("が に へ", next) {
            say(&mut words[i], "ホウ");
        } else if (last == "の" && begins("です でし", next))
            || (listed("この その あの どの", last) && listed("は も と です を", next))
        {
            say(&mut words[i], "カタ");
        }
    }

    // A market one goes to is いちば; a market in money or in trade is しじょう.
    if surface == "市場" && reading == "シジョウ" {
        let buying = next == "に" && clues.around(Clue::Buys, start);
        if listed("で へ まで", next) || listed("魚 朝 青物", last) || buying {
            say(&mut words[i], "イチバ");
        }
    }
    // 体中 is からだじゅう.
    if surface == "体" && after.is_some() && next == "中" {
        say(&mut words[i], "カラダ");
    }
    // The body one washes is からだ; 身体検査 keeps しんたい.
    if surface == "身体"
        && reading == "シンタイ"
        && (after.is_none() || after_pos.is_some_and(|p| p.starts_with("助詞")))
    {
        say(&mut words[i], "カラダ");
    }
    // An animal's 角 is its horn.
    if surface == "角" && last == "の" && listed("鬼 牛 鹿 羊 山羊 雄牛 サイ", far) {
        say(&mut words[i], "ツノ");
    }
    // 最中 one eats is a もなか.
    if surface == "最中" && next == "を" && then.starts_with('食') {
        say(&mut words[i], "モナカ");
    }
    // 弾く is to play where an instrument is named, はじく otherwise.
    if surface.starts_with('弾') && reading.starts_with("ハジ") && clues.around(Clue::Instrument, start) {
        say(&mut words[i], with_head("ヒ", reading, 2));
    }

    // Idioms: お腹が空く is すく, not あく; 寒気がする is さむけ; 大人気ない is おとなげない.
    if listed("お腹 腹 小腹", surface) && listed("が も", next) && then.starts_with('空') {
        if let Some(second) = second.filter(|&n| words[n].reading.starts_with('ア')) {
            let said = with_head("ス", &words[second].reading, 1);
            say(&mut words[second], said);
        }
    }
    if listed("お腹 腹 小腹", last) && surface.starts_with('空') && reading.starts_with('ア') {
        say(&mut words[i], with_head("ス", reading, 1));
    }
    if surface == "寒気" && next == "が" && second_base == Some("する") {
        say(&mut words[i], "サムケ");
    }
    if surface == "大" && next == "人気" && second_base.is_some_and(|b| b == "無い" || b == "ない") {
        if let Some(after) = after {
            say(&mut words[i], "オトナ");
            say(&mut words[after], "ゲ");
        }
    }
}
