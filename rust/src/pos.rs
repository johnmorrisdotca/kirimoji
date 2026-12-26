/// The English name of a part of speech: noun, proper noun, particle, verb and so on; `pos` itself when it has none.
///
/// ```
/// assert_eq!(kirimoji::pos_name("名詞-固有名詞"), "proper noun");
/// assert_eq!(kirimoji::pos_name("助詞-格助詞"), "particle");
/// ```
pub fn pos_name(pos: &str) -> &str {
    let named = |pos: &str| {
        Some(match pos {
            "名詞" => "noun",
            "名詞-固有名詞" => "proper noun",
            "名詞-数詞" => "number",
            "代名詞" => "pronoun",
            "形状詞" => "adjectival noun",
            "連体詞" => "determiner",
            "副詞" => "adverb",
            "接続詞" => "conjunction",
            "感動詞" => "interjection",
            "動詞" => "verb",
            "形容詞" => "adjective",
            "助動詞" => "auxiliary",
            "助詞" => "particle",
            "接頭辞" => "prefix",
            "接尾辞" => "suffix",
            "記号" => "symbol",
            "補助記号" => "mark",
            "空白" => "space",
            _ => return None,
        })
    };
    named(pos).or_else(|| named(pos.split('-').next().unwrap_or(pos))).unwrap_or(pos)
}
