//! Speed, time to the first words and memory of the Rust crates, on the texts `python/benchmark/texts.mjs` writes.
//! usage: kirimoji-benchmark <system> speed|first|memory <texts.json> <model or dictionary>

use std::hint::black_box;
use std::time::Instant;

use lindera::dictionary::load_dictionary;
use lindera::mode::Mode;
use lindera::segmenter::Segmenter;
use lindera::analysis::tokenizer::Tokenizer;

/// Gives a text's count of words, having asked for the surface, reading and dictionary form of each.
type Split = Box<dyn FnMut(&str) -> usize>;

fn load(system: &str, path: &str) -> Split {
    match system {
        "kirimoji" => {
            let model = kirimoji::Model::open(path).expect("a model");
            Box::new(move |text| black_box(model.split(text)).len())
        }
        "vibrato" => {
            let file = std::io::BufReader::new(std::fs::File::open(path).expect("a dictionary"));
            let dictionary = vibrato::Dictionary::read(file).expect("a dictionary");
            let tokenizer = vibrato::Tokenizer::new(dictionary);
            Box::new(move |text| {
                let mut worker = tokenizer.new_worker();
                worker.reset_sentence(text);
                worker.tokenize();
                for token in worker.token_iter() {
                    black_box((token.surface().to_string(), token.feature().to_string()));
                }
                worker.num_tokens()
            })
        }
        "vaporetto" => {
            let file = std::io::BufReader::new(std::fs::File::open(path).expect("a model"));
            let model = vaporetto::Model::read(file).expect("a model");
            let predictor = vaporetto::Predictor::new(model, true).expect("a predictor");
            Box::new(move |text| {
                let Ok(mut sentence) = vaporetto::Sentence::from_raw(text) else { return 0 };
                predictor.predict(&mut sentence);
                sentence.fill_tags();
                let mut count = 0;
                for token in sentence.iter_tokens() {
                    black_box(token.surface().to_string());
                    black_box(token.tags().iter().map(|tag| tag.as_ref().map(ToString::to_string)).collect::<Vec<_>>());
                    count += 1;
                }
                count
            })
        }
        "lindera" => {
            let dictionary = load_dictionary(path).expect("a dictionary");
            let tokenizer = Tokenizer::new(Segmenter::new(Mode::Normal, dictionary, None));
            Box::new(move |text| {
                let mut tokens = tokenizer.tokenize(text).expect("words");
                for token in &mut tokens {
                    black_box(token.details().iter().map(ToString::to_string).collect::<Vec<_>>());
                }
                tokens.len()
            })
        }
        _ => panic!("no such system: {system}"),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let [system, what, texts, path] = &args[..] else { panic!("usage: <system> speed|first|memory <texts> <path>") };
    if what == "first" {
        let start = Instant::now();
        let count = load(system, path)("今日は東京で友達と映画を見ました。");
        println!("{{\"ms\": {:.2}, \"words\": {count}}}", start.elapsed().as_secs_f64() * 1000.0);
        return;
    }
    let texts: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(texts).expect("texts")).expect("JSON");
    let of = |key: &str| -> Vec<String> {
        texts[key].as_array().expect("a list").iter().map(|t| t.as_str().expect("a text").to_string()).collect()
    };
    let mut split = load(system, path);
    if what == "memory" {
        let mut done = 0;
        for text in of("long") {
            split(&text);
            done += text.chars().count();
            if done >= 100_000 {
                break;
            }
        }
        return;
    }
    let speed = |split: &mut Split, list: Vec<String>| {
        let characters: usize = list.iter().map(|t| t.chars().count()).sum();
        let best = (0..7)
            .map(|_| {
                let start = Instant::now();
                black_box(list.iter().map(|t| split(t)).sum::<usize>());
                start.elapsed().as_secs_f64()
            })
            .fold(f64::MAX, f64::min);
        (characters as f64 / best).round()
    };
    let long = speed(&mut split, of("long"));
    let short = speed(&mut split, of("short"));
    println!("{{\"long\": {long}, \"short\": {short}}}");
}
