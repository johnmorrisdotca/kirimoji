// usage: kirimoji_test model.bin.gz [vectors.txt]
#include <fstream>
#include <iostream>
#include <string>
#include <thread>
#include <vector>

#include <kirimoji.hpp>

extern "C" int kirimoji_c_checks(void);

namespace {

int failed = 0;

#define CHECK(condition)                                                                                               \
    do {                                                                                                               \
        if (!(condition)) {                                                                                            \
            std::cerr << __FILE__ << ':' << __LINE__ << ": " #condition "\n";                                          \
            ++failed;                                                                                                  \
        }                                                                                                              \
    } while (false)

template <class Call> bool refused(kirimoji::ErrorCode code, Call call) {
    try {
        call();
    } catch (const kirimoji::Error &error) {
        return error.code() == code;
    }
    return false;
}

std::string unhex(const std::string &hex) {
    const auto digit = [](char c) { return c <= '9' ? c - '0' : c - 'a' + 10; };
    std::string out;
    for (std::size_t i = 0; i + 1 < hex.size(); i += 2) out += static_cast<char>(digit(hex[i]) * 16 + digit(hex[i + 1]));
    return out;
}

// The form scripts/native-vectors.mjs writes.
std::string said_of(const std::string &text) {
    std::string said;
    for (const auto units : {kirimoji::Units::Short, kirimoji::Units::Long}) {
        for (const auto &w : kirimoji::split(text, units)) {
            said += w.surface + '|' + std::to_string(w.start) + '|' + std::to_string(w.end) + '|' + w.reading + '|' +
                    w.base + '|' + w.pos + '|' + (w.known ? "true" : "false") + '\x1f';
        }
        said += '\x1e';
        for (const auto script : {kirimoji::Script::Hiragana, kirimoji::Script::Katakana, kirimoji::Script::Latin}) {
            said += kirimoji::read(text, script, units) + '\x1e';
        }
        for (const auto &p : kirimoji::furigana(text, units)) {
            said += p.text + '|' + std::to_string(p.start) + '|' + std::to_string(p.end) + '|' +
                    p.reading.value_or("") + '\x1f';
        }
        said += '\x1e' + kirimoji::ruby_html(text, units) + '\x1e';
    }
    return said;
}

} // namespace

int main(int argc, char **argv) {
    failed += kirimoji_c_checks();

    const std::string text = "😀東京に行った。";
    const auto words = kirimoji::split(text);
    CHECK(words.size() == 6);
    for (const auto &word : words) CHECK(text.substr(word.start, word.end - word.start) == word.surface);
    CHECK(words.at(3).reading == "イッ" && words.at(3).base == "行く" && words.at(3).known);
    CHECK(kirimoji::pos_name(words.at(1).pos) == "proper noun");
    CHECK(kirimoji::pos_name("unknown-name") == "unknown-name");
    CHECK(kirimoji::read("図書館", kirimoji::Script::Latin, kirimoji::Units::Long) == "toshokan");
    CHECK(kirimoji::furigana("食べる").size() == 2 && !kirimoji::furigana("食べる")[1].reading);
    CHECK(kirimoji::ruby_html("<b>") == "&lt;b&gt;");
    CHECK(kirimoji::split("").empty() && kirimoji::read("").empty());
    const auto &bundled = kirimoji::Model::bundled();
    CHECK(bundled.readings("本を").at(0).text == "ほん");
    CHECK(bundled.words_at("本を読む", 0).at(0).surface == "本");
    CHECK(bundled.words_at("本", 1).empty() && bundled.words_at("本", 99).empty());
    CHECK(refused(kirimoji::ErrorCode::BadArgument, [] { kirimoji::split("\xc0\x80"); }));
    CHECK(refused(kirimoji::ErrorCode::NotAModel, [] { kirimoji::Model::from_bytes("no model"); }));
    CHECK(refused(kirimoji::ErrorCode::Io, [] { kirimoji::Model::open("no/such/file"); }));
    // A folder: whatever the system makes of reading one, what comes out is an Error.
    try {
        kirimoji::Model::open(".");
        CHECK(!"a folder was taken for a model");
    } catch (const kirimoji::Error &) {
    }

    CHECK(argc > 1);
    if (argc > 1) {
        auto model = kirimoji::Model::open(argv[1]);
        CHECK(model.words() == bundled.words());
        const auto moved = std::move(model);
        CHECK(moved.split("本").at(0).reading == "ホン");
        std::ifstream file(argv[1], std::ios::binary);
        const std::string whole{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
        // Cut at many places and changed at many places: refused each time, never read out of bounds.
        for (std::size_t cut = 0; cut < whole.size(); cut += whole.size() / 23 + 1) {
            try {
                kirimoji::Model::from_bytes(std::string_view(whole).substr(0, cut));
                CHECK(cut == whole.size());
            } catch (const kirimoji::Error &) {
            }
            std::string changed = whole;
            changed[cut] = static_cast<char>(changed[cut] ^ 0x41);
            try {
                // A few bytes of a gzip header say nothing about the contents.
                CHECK(kirimoji::Model::from_bytes(changed).words() == bundled.words() && cut < 10);
            } catch (const kirimoji::Error &) {
            }
        }
    }

    std::vector<std::thread> threads;
    const std::string expected = kirimoji::read("今日は東京で映画を見ました。");
    for (int i = 0; i < 8; ++i) {
        threads.emplace_back([&expected] {
            for (int n = 0; n < 100; ++n) {
                if (kirimoji::read("今日は東京で映画を見ました。") != expected) std::abort();
            }
        });
    }
    for (auto &thread : threads) thread.join();

    if (argc > 2) {
        std::ifstream vectors(argv[2]);
        std::string line;
        std::size_t count = 0;
        std::size_t different = 0;
        while (std::getline(vectors, line)) {
            const auto tab = line.find('\t');
            const std::string given = unhex(line.substr(0, tab));
            if (said_of(given) != unhex(line.substr(tab + 1))) {
                if (different++ < 3) std::cerr << "different from TypeScript: " << given << '\n';
            }
            ++count;
        }
        std::cout << count << " texts as TypeScript, " << different << " different\n";
        CHECK(count > 3000 && different == 0);
    }

    std::cout << (failed ? "failed " : "passed ") << failed << '\n';
    return failed ? 1 : 0;
}
