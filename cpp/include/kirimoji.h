/* Kirimoji 切り文字: Japanese words, with their readings, dictionary forms and furigana. The C interface.
 *
 * Text goes in and comes out as UTF-8 with its length in bytes. Nothing is ended by a zero byte. Places (start, end)
 * are bytes of the text given. Text that is not UTF-8 is refused with KIRIMOJI_BAD_ARGUMENT.
 *
 * Every function that returns a pointer returns NULL when it refuses, and puts the reason in *error when error is not
 * NULL. What a function returns is freed with the matching _free; NULL may be freed. The texts inside a result live as
 * long as the result. A model may be used from several threads at once.
 *
 * The dictionary comes from UniDic-mecab 2.1.2 under its BSD licence: a program that carries a model has to carry
 * NOTICE.md.
 */
#ifndef KIRIMOJI_H
#define KIRIMOJI_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define KIRIMOJI_OK 0
#define KIRIMOJI_NOT_A_MODEL 1
#define KIRIMOJI_MODEL_CUT_SHORT 2
#define KIRIMOJI_MODEL_NEWER 3
#define KIRIMOJI_MODEL_DAMAGED 4
#define KIRIMOJI_BAD_ARGUMENT 5

#define KIRIMOJI_SHORT 0
#define KIRIMOJI_LONG 1

#define KIRIMOJI_HIRAGANA 0
#define KIRIMOJI_KATAKANA 1
#define KIRIMOJI_LATIN 2

typedef struct kirimoji_model kirimoji_model;
typedef struct kirimoji_words kirimoji_words;
typedef struct kirimoji_parts kirimoji_parts;
typedef struct kirimoji_pieces kirimoji_pieces;
typedef struct kirimoji_candidates kirimoji_candidates;
typedef struct kirimoji_string kirimoji_string;

typedef struct kirimoji_text {
    const char *data;
    size_t length;
} kirimoji_text;

typedef struct kirimoji_word {
    kirimoji_text surface;
    size_t start;
    size_t end;
    kirimoji_text reading; /* In katakana; empty when it cannot be told. */
    kirimoji_text base;    /* The dictionary form. */
    kirimoji_text pos;     /* The part of speech, as UniDic names it. */
    int known;             /* 0 for a guess from the kind of its characters. */
} kirimoji_word;

typedef struct kirimoji_part {
    kirimoji_text text;
    size_t start;
    size_t end;
    kirimoji_text reading; /* In hiragana. */
    int has_reading;
} kirimoji_part;

typedef struct kirimoji_piece {
    size_t start;
    size_t end;
    kirimoji_text text;
    kirimoji_text space;
} kirimoji_piece;

typedef struct kirimoji_candidate {
    kirimoji_text surface;
    kirimoji_text reading;
    int32_t cost;
} kirimoji_candidate;

/* The model inside the library, about 1.5 MB, read at the first call. It is never freed. */
const kirimoji_model *kirimoji_bundled(void);
/* A .bin or .bin.gz model file's bytes. */
kirimoji_model *kirimoji_model_read(const uint8_t *data, size_t length, int *error);
void kirimoji_model_free(kirimoji_model *model);
size_t kirimoji_model_words(const kirimoji_model *model);

kirimoji_words *kirimoji_split(const kirimoji_model *model, const char *text, size_t length, int units, int *error);
size_t kirimoji_words_count(const kirimoji_words *words);
int kirimoji_words_get(const kirimoji_words *words, size_t at, kirimoji_word *out);
void kirimoji_words_free(kirimoji_words *words);

/* The reading of a whole text. */
kirimoji_string *kirimoji_read(const kirimoji_model *model, const char *text, size_t length, int units, int script,
                               int *error);
/* The text as HTML with <ruby>, text and readings escaped. */
kirimoji_string *kirimoji_ruby_html(const kirimoji_model *model, const char *text, size_t length, int units,
                                    int *error);
kirimoji_text kirimoji_string_text(const kirimoji_string *string);
void kirimoji_string_free(kirimoji_string *string);

kirimoji_parts *kirimoji_furigana(const kirimoji_model *model, const char *text, size_t length, int units, int *error);
size_t kirimoji_parts_count(const kirimoji_parts *parts);
int kirimoji_parts_get(const kirimoji_parts *parts, size_t at, kirimoji_part *out);
void kirimoji_parts_free(kirimoji_parts *parts);

/* The reading as pieces that keep their place in the text. */
kirimoji_pieces *kirimoji_readings(const kirimoji_model *model, const char *text, size_t length, int units,
                                   int script, int *error);
size_t kirimoji_pieces_count(const kirimoji_pieces *pieces);
int kirimoji_pieces_get(const kirimoji_pieces *pieces, size_t at, kirimoji_piece *out);
void kirimoji_pieces_free(kirimoji_pieces *pieces);

/* The dictionary words that start at byte `start`, cheapest first. */
kirimoji_candidates *kirimoji_words_at(const kirimoji_model *model, const char *text, size_t length, size_t start,
                                       int *error);
size_t kirimoji_candidates_count(const kirimoji_candidates *candidates);
int kirimoji_candidates_get(const kirimoji_candidates *candidates, size_t at, kirimoji_candidate *out);
void kirimoji_candidates_free(kirimoji_candidates *candidates);

/* The English name of a part of speech. For a name the library does not know, the text given is returned, so the
 * result lives as long as `pos` does, or longer. */
kirimoji_text kirimoji_pos_name(const char *pos, size_t length);

#ifdef __cplusplus
}
#endif

#endif
