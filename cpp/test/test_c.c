/* The header is read by a C compiler too, and these are its edges. */
#include <kirimoji.h>
#include <string.h>

int kirimoji_c_checks(void) {
    const kirimoji_model *model = kirimoji_bundled();
    const char *text = "本を読む";
    int error = -1;
    int failed = 0;
    kirimoji_word word;
    kirimoji_words *words = kirimoji_split(model, text, strlen(text), KIRIMOJI_SHORT, &error);
    failed += words == NULL || error != KIRIMOJI_OK || kirimoji_words_count(words) != 3;
    failed += kirimoji_words_get(words, 0, &word) != KIRIMOJI_OK || word.surface.length != strlen("本");
    failed += kirimoji_words_get(words, 3, &word) != KIRIMOJI_BAD_ARGUMENT;
    failed += kirimoji_words_get(words, 0, NULL) != KIRIMOJI_BAD_ARGUMENT;
    kirimoji_words_free(words);
    words = kirimoji_split(model, NULL, 0, KIRIMOJI_SHORT, &error);
    failed += words == NULL || kirimoji_words_count(words) != 0;
    kirimoji_words_free(words);
    failed += kirimoji_split(model, NULL, 3, KIRIMOJI_SHORT, &error) != NULL || error != KIRIMOJI_BAD_ARGUMENT;
    failed += kirimoji_split(NULL, text, strlen(text), KIRIMOJI_SHORT, NULL) != NULL;
    failed += kirimoji_split(model, text, strlen(text), 7, &error) != NULL || error != KIRIMOJI_BAD_ARGUMENT;
    failed += kirimoji_split(model, "\xff", 1, KIRIMOJI_SHORT, &error) != NULL || error != KIRIMOJI_BAD_ARGUMENT;
    /* Cut in the middle of a character. */
    failed += kirimoji_read(model, text, 2, KIRIMOJI_SHORT, KIRIMOJI_HIRAGANA, &error) != NULL;
    failed += kirimoji_model_read(NULL, 4, &error) != NULL || error != KIRIMOJI_BAD_ARGUMENT;
    failed += kirimoji_model_read((const uint8_t *)"nothing here", 12, &error) != NULL ||
              error != KIRIMOJI_NOT_A_MODEL;
    kirimoji_words_free(NULL);
    kirimoji_string_free(NULL);
    kirimoji_parts_free(NULL);
    kirimoji_pieces_free(NULL);
    kirimoji_candidates_free(NULL);
    kirimoji_model_free(NULL);
    kirimoji_model_free((kirimoji_model *)model);
    failed += kirimoji_model_words(model) < 100000;
    return failed;
}
