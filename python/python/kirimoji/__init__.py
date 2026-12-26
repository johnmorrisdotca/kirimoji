"""Kirimoji 切り文字: Japanese words, with their readings, dictionary forms and furigana.

>>> import kirimoji
>>> [word.surface for word in kirimoji.split("東京に行った。")]
['東京', 'に', '行っ', 'た', '。']
>>> kirimoji.read("東京へ行きました。")
'とうきょうへいきました。'

Places (``start``, ``end``) count code points, so ``text[word.start:word.end] == word.surface``.

The dictionary comes from UniDic-mecab 2.1.2, under its BSD licence: see NOTICE.md in the package's metadata.
"""

from __future__ import annotations

from functools import cache

from ._errors import KirimojiError
from ._kirimoji import Candidate, Model, Part, Piece, Word, __version__
from ._kirimoji import pos_name as _pos_name

__all__ = [
    "Candidate",
    "KirimojiError",
    "Model",
    "Part",
    "Piece",
    "Word",
    "__version__",
    "furigana",
    "pos_name",
    "read",
    "readings",
    "ruby_html",
    "split",
    "words_at",
]


@cache
def _model() -> Model:
    return Model.bundled()


def split(text: str, *, units: str = "short") -> list[Word]:
    """Splits a text into words. ``units="long"`` gives 図書館 where ``"short"`` gives 図書 and 館."""
    return _model().split(text, units=units)


def read(text: str, *, script: str = "hiragana", units: str = "short") -> str:
    """The reading of a whole text, in ``"hiragana"``, ``"katakana"`` or ``"latin"``."""
    return _model().read(text, script=script, units=units)


def readings(text: str, *, script: str = "hiragana", units: str = "short") -> list[Piece]:
    """The reading of a whole text as pieces that keep their place in it."""
    return _model().readings(text, script=script, units=units)


def furigana(text: str, *, units: str = "short") -> list[Part]:
    """The text in stretches, with the kana to set over those that need any."""
    return _model().furigana(text, units=units)


def ruby_html(text: str, *, units: str = "short") -> str:
    """The text as HTML with ``<ruby>``; text and readings are escaped."""
    return _model().ruby_html(text, units=units)


def words_at(text: str, start: int) -> list[Candidate]:
    """The dictionary words that start at code point ``start``, cheapest first."""
    return _model().words_at(text, start)


def pos_name(pos: str, language: str = "en") -> str:
    """The English name of a part of speech (``"en"``), or the dictionary's own name (``"ja"``)."""
    if language not in ("en", "ja"):
        raise KirimojiError("bad-argument", 'kirimoji: a language is "en" or "ja"')
    return pos if language == "ja" else _pos_name(pos)
