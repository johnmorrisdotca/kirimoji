"""Every package, used with its default settings. ``load(name)`` returns a function from a text to a list of tokens:
(surface, reading, dictionary form, lemma's reading, pronunciation). The last two are filled only where a dictionary
gives how a word is said rather than how kana writes it; the scorer turns them into kana.

``BENCH_DATA`` is the folder ``fetch.sh`` filled; ``KIRIMOJI_DATA`` the repository's ``data/``.
"""

import os
from pathlib import Path


def _data():
    return Path(os.environ["BENCH_DATA"])


def _has(value):
    return value if value and value != "*" else ""


def kirimoji(name):
    def load():
        import kirimoji as k

        model = k.Model.bundled(name)
        return lambda text: [(w.surface, w.reading, w.base, "", "") for w in model.split(text)]

    return load


def sudachi(mode):
    def load():
        from sudachipy import Dictionary, SplitMode

        tokenizer = Dictionary().create(mode=getattr(SplitMode, mode))
        return lambda text: [
            (m.surface(), m.reading_form(), m.dictionary_form(), "", "") for m in tokenizer.tokenize(text)
        ]

    return load


def fugashi():
    from fugashi import Tagger

    tagger = Tagger()

    def run(text):
        out = []
        for word in tagger(text):
            f = word.feature
            out.append((word.surface, _has(getattr(f, "kana", "")), _has(getattr(f, "orthBase", "")), "", ""))
        return out

    return run


def janome():
    from janome.tokenizer import Tokenizer

    tokenizer = Tokenizer()
    return lambda text: [(t.surface, _has(t.reading), _has(t.base_form), "", "") for t in tokenizer.tokenize(text)]


def _ipadic(surface, fields):
    at = lambda i: _has(fields[i]) if len(fields) > i else ""
    return (surface, at(7), at(6), "", "")


def _unidic(surface, fields):
    # UniDic 2.1.2: 6 the reading of the lemma, 9 how the word is said, 10 the dictionary form.
    at = lambda i: _has(fields[i]) if len(fields) > i else ""
    return (surface, "", at(10), at(6), at(9))


def vibrato(dictionary, kind):
    def load():
        import vibrato as v

        tokenizer = v.Vibrato((_data() / "vibrato" / f"{dictionary}.dic").read_bytes())

        def run(text):
            out = []
            for t in tokenizer.tokenize(text):
                surface, feature = t.surface(), t.feature()
                if kind == "compact":
                    # The part of speech, then the pronunciation.
                    said = feature.split(",")[-1]
                    out.append((surface, "", "", "", _has(said)))
                else:
                    out.append((_ipadic if kind == "ipadic" else _unidic)(surface, feature.split(",")))
            return out

        return run

    return load


def vaporetto():
    import vaporetto as v

    tokenizer = v.Vaporetto((_data() / "vaporetto" / "model.bin").read_bytes(), predict_tags=True)
    # Tags: the part of speech, then the reading. It gives no dictionary form.
    return lambda text: [(t.surface(), t.tag(1) or "", "", "", "") for t in tokenizer.tokenize(text)]


def lindera(dictionary):
    def load():
        from lindera import Mode, Tokenizer, load_dictionary

        data = Path(os.environ["KIRIMOJI_DATA"]) / f"lindera-{dictionary}"
        tokenizer = Tokenizer(load_dictionary(str(data)), Mode.normal())
        read = _ipadic if dictionary == "ipadic" else _unidic
        return lambda text: [read(t.surface, t.details) for t in tokenizer.tokenize(text)]

    return load


SYSTEMS = {
    "kirimoji (m)": kirimoji("m"),
    "kirimoji (m1)": kirimoji("m1"),
    "kirimoji (s)": kirimoji("s"),
    "SudachiPy A (core)": sudachi("A"),
    "SudachiPy C (core)": sudachi("C"),
    "fugashi + unidic-lite": lambda: fugashi(),
    "Janome": lambda: janome(),
    "vibrato (IPADIC)": vibrato("ipadic-mecab-2_7_0", "ipadic"),
    "vibrato (UniDic 2.1.2)": vibrato("unidic-mecab-2_1_2", "unidic"),
    "vibrato (BCCWJ+UniDic compact)": vibrato("bccwj-suw+unidic-cwj-3_1_1-extracted+compact", "compact"),
    "Vaporetto": lambda: vaporetto(),
    "lindera (IPADIC)": lindera("ipadic"),
    "lindera (UniDic)": lindera("unidic"),
}
