// Kirimoji 切り文字: Japanese words, with their readings, dictionary forms and furigana. C++17, over kirimoji.h.
//
//     for (const auto &word : kirimoji::split("東京に行った。")) std::cout << word.surface << '\n';
//
// Text is UTF-8 and places are bytes, so text.substr(word.start, word.end - word.start) is the word.
#ifndef KIRIMOJI_HPP
#define KIRIMOJI_HPP

#include <cstddef>
#include <cstdint>
#include <fstream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>

#include "kirimoji.h"

namespace kirimoji {

enum class Units { Short = KIRIMOJI_SHORT, Long = KIRIMOJI_LONG };
enum class Script { Hiragana = KIRIMOJI_HIRAGANA, Katakana = KIRIMOJI_KATAKANA, Latin = KIRIMOJI_LATIN };
enum class ErrorCode {
    NotAModel = KIRIMOJI_NOT_A_MODEL,
    ModelCutShort = KIRIMOJI_MODEL_CUT_SHORT,
    ModelNewer = KIRIMOJI_MODEL_NEWER,
    ModelDamaged = KIRIMOJI_MODEL_DAMAGED,
    BadArgument = KIRIMOJI_BAD_ARGUMENT,
    Io = 6,
};

class Error : public std::runtime_error {
  public:
    Error(ErrorCode code, const std::string &message) : std::runtime_error("kirimoji: " + message), code_(code) {}
    ErrorCode code() const noexcept { return code_; }

  private:
    ErrorCode code_;
};

struct Word {
    std::string surface;
    std::size_t start;
    std::size_t end;
    std::string reading; // In katakana; empty when it cannot be told.
    std::string base;    // The dictionary form.
    std::string pos;     // The part of speech, as UniDic names it.
    bool known;          // False for a guess from the kind of its characters.
};

struct Part {
    std::string text;
    std::size_t start;
    std::size_t end;
    std::optional<std::string> reading; // In hiragana; none over kana and what is not read.
};

struct Piece {
    std::size_t start;
    std::size_t end;
    std::string text;
    std::string space;
};

struct Candidate {
    std::string surface;
    std::string reading;
    std::int32_t cost;
};

namespace detail {

inline std::string copy(kirimoji_text text) { return text.length ? std::string(text.data, text.length) : std::string(); }

inline void check(const void *result, int error) {
    if (result) return;
    const char *message = "the text is not UTF-8, or an argument is out of range";
    if (error == KIRIMOJI_NOT_A_MODEL) message = "not a model file this version reads";
    if (error == KIRIMOJI_MODEL_CUT_SHORT) message = "the model file is cut short or has been added to";
    if (error == KIRIMOJI_MODEL_NEWER) message = "this model was made by a newer version";
    if (error == KIRIMOJI_MODEL_DAMAGED) message = "the model file has changed since it was made";
    throw Error(static_cast<ErrorCode>(error), message);
}

template <class T, void (*Free)(T *)> struct Deleter {
    void operator()(T *pointer) const noexcept { Free(pointer); }
};
template <class T, void (*Free)(T *)> using Owned = std::unique_ptr<T, Deleter<T, Free>>;

} // namespace detail

// The dictionary, ready to split with. It can be moved, not copied, and used from several threads at once.
class Model {
  public:
    // The model inside the library.
    static const Model &bundled() {
        static const Model model(kirimoji_bundled(), false);
        return model;
    }

    // The bytes of a .bin or .bin.gz model file.
    static Model from_bytes(std::string_view bytes) {
        int error = 0;
        kirimoji_model *model =
            kirimoji_model_read(reinterpret_cast<const std::uint8_t *>(bytes.data()), bytes.size(), &error);
        detail::check(model, error);
        return Model(model, true);
    }

    static Model open(const std::string &path) {
        std::ifstream file(path, std::ios::binary);
        if (!file) throw Error(ErrorCode::Io, "cannot open " + path);
        // Read through the stream, which notes a failure; its buffer alone would throw one that is not an Error.
        std::string bytes;
        char block[65536];
        while (file.read(block, sizeof block) || file.gcount() > 0) {
            bytes.append(block, static_cast<std::size_t>(file.gcount()));
            if (bytes.size() > (std::size_t{64} << 20)) throw Error(ErrorCode::NotAModel, "too large to be a model");
        }
        if (file.bad()) throw Error(ErrorCode::Io, "cannot read " + path);
        return from_bytes(bytes);
    }

    // How many rows the word list has.
    std::size_t words() const noexcept { return kirimoji_model_words(model_.get()); }

    std::vector<Word> split(std::string_view text, Units units = Units::Short) const {
        int error = 0;
        const detail::Owned<kirimoji_words, kirimoji_words_free> found(
            kirimoji_split(model_.get(), text.data(), text.size(), static_cast<int>(units), &error));
        detail::check(found.get(), error);
        std::vector<Word> out(kirimoji_words_count(found.get()));
        for (std::size_t i = 0; i < out.size(); ++i) {
            kirimoji_word w{};
            kirimoji_words_get(found.get(), i, &w);
            out[i] = {detail::copy(w.surface), w.start,          w.end,       detail::copy(w.reading),
                      detail::copy(w.base),    detail::copy(w.pos), w.known != 0};
        }
        return out;
    }

    // The reading of a whole text.
    std::string read(std::string_view text, Script script = Script::Hiragana, Units units = Units::Short) const {
        int error = 0;
        return string(kirimoji_read(model_.get(), text.data(), text.size(), static_cast<int>(units),
                                    static_cast<int>(script), &error),
                      error);
    }

    // The text as HTML with <ruby>, text and readings escaped.
    std::string ruby_html(std::string_view text, Units units = Units::Short) const {
        int error = 0;
        return string(kirimoji_ruby_html(model_.get(), text.data(), text.size(), static_cast<int>(units), &error),
                      error);
    }

    std::vector<Part> furigana(std::string_view text, Units units = Units::Short) const {
        int error = 0;
        const detail::Owned<kirimoji_parts, kirimoji_parts_free> found(
            kirimoji_furigana(model_.get(), text.data(), text.size(), static_cast<int>(units), &error));
        detail::check(found.get(), error);
        std::vector<Part> out(kirimoji_parts_count(found.get()));
        for (std::size_t i = 0; i < out.size(); ++i) {
            kirimoji_part p{};
            kirimoji_parts_get(found.get(), i, &p);
            out[i] = {detail::copy(p.text), p.start, p.end,
                      p.has_reading ? std::optional<std::string>(detail::copy(p.reading)) : std::nullopt};
        }
        return out;
    }

    std::vector<Piece> readings(std::string_view text, Script script = Script::Hiragana,
                                Units units = Units::Short) const {
        int error = 0;
        const detail::Owned<kirimoji_pieces, kirimoji_pieces_free> found(
            kirimoji_readings(model_.get(), text.data(), text.size(), static_cast<int>(units),
                              static_cast<int>(script), &error));
        detail::check(found.get(), error);
        std::vector<Piece> out(kirimoji_pieces_count(found.get()));
        for (std::size_t i = 0; i < out.size(); ++i) {
            kirimoji_piece p{};
            kirimoji_pieces_get(found.get(), i, &p);
            out[i] = {p.start, p.end, detail::copy(p.text), detail::copy(p.space)};
        }
        return out;
    }

    // The dictionary words that start at byte `start`, cheapest first.
    std::vector<Candidate> words_at(std::string_view text, std::size_t start) const {
        int error = 0;
        const detail::Owned<kirimoji_candidates, kirimoji_candidates_free> found(
            kirimoji_words_at(model_.get(), text.data(), text.size(), start, &error));
        detail::check(found.get(), error);
        std::vector<Candidate> out(kirimoji_candidates_count(found.get()));
        for (std::size_t i = 0; i < out.size(); ++i) {
            kirimoji_candidate c{};
            kirimoji_candidates_get(found.get(), i, &c);
            out[i] = {detail::copy(c.surface), detail::copy(c.reading), c.cost};
        }
        return out;
    }

  private:
    struct Release {
        bool owned;
        void operator()(const kirimoji_model *model) const noexcept {
            if (owned) kirimoji_model_free(const_cast<kirimoji_model *>(model));
        }
    };

    Model(const kirimoji_model *model, bool owned) : model_(model, Release{owned}) {}

    static std::string string(kirimoji_string *made, int error) {
        const detail::Owned<kirimoji_string, kirimoji_string_free> owned(made);
        detail::check(owned.get(), error);
        return detail::copy(kirimoji_string_text(owned.get()));
    }

    std::unique_ptr<const kirimoji_model, Release> model_;
};

inline std::vector<Word> split(std::string_view text, Units units = Units::Short) {
    return Model::bundled().split(text, units);
}
inline std::string read(std::string_view text, Script script = Script::Hiragana, Units units = Units::Short) {
    return Model::bundled().read(text, script, units);
}
inline std::vector<Part> furigana(std::string_view text, Units units = Units::Short) {
    return Model::bundled().furigana(text, units);
}
inline std::string ruby_html(std::string_view text, Units units = Units::Short) {
    return Model::bundled().ruby_html(text, units);
}
// The English name of a part of speech, or `pos` itself.
inline std::string pos_name(std::string_view pos) { return detail::copy(kirimoji_pos_name(pos.data(), pos.size())); }

} // namespace kirimoji

#endif
