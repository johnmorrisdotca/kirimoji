"""usage: python -m unittest discover -s python/tests

The last test holds this version to the TypeScript one. It runs where ``KIRIMOJI_VECTORS`` names a file made by
``node scripts/native-vectors.mjs points <file>``.
"""

import os
import pickle
import tempfile
import threading
import unittest
from pathlib import Path

import kirimoji


class Splitting(unittest.TestCase):
    def test_words(self):
        words = kirimoji.split("東京に行った。")
        self.assertEqual([w.surface for w in words], ["東京", "に", "行っ", "た", "。"])
        went = words[2]
        self.assertEqual((went.reading, went.base, went.known), ("イッ", "行く", True))
        self.assertEqual(kirimoji.pos_name(words[0].pos), "proper noun")
        self.assertEqual(kirimoji.pos_name(words[0].pos, "ja"), words[0].pos)
        self.assertIn("surface='行っ'", repr(went))

    def test_places_count_code_points(self):
        text = "😀𠮷野家へ🇨🇦か\u3099行く"
        for word in kirimoji.split(text):
            self.assertEqual(text[word.start : word.end], word.surface)
        for part in kirimoji.furigana(text):
            self.assertEqual(text[part.start : part.end], part.text)
        for piece in kirimoji.readings(text, script="latin"):
            self.assertLessEqual(piece.end, len(text))

    def test_readings_and_furigana(self):
        self.assertEqual(kirimoji.read("東京へ行きました。"), "とうきょうへいきました。")
        self.assertEqual(kirimoji.read("図書館", script="latin", units="long"), "toshokan")
        self.assertEqual(kirimoji.read("本", script="katakana"), "ホン")
        self.assertEqual([p.text for p in kirimoji.furigana("食べる")], ["食", "べる"])
        self.assertIsNone(kirimoji.furigana("食べる")[1].reading)
        self.assertEqual(kirimoji.ruby_html("本"), "<ruby>本<rp>(</rp><rt>ほん</rt><rp>)</rp></ruby>")
        self.assertEqual(kirimoji.ruby_html("<b>"), "&lt;b&gt;")
        self.assertEqual(kirimoji.words_at("😀本を読む", 1)[0].surface, "本")
        self.assertEqual(kirimoji.words_at("本", 5), [])

    def test_values(self):
        for make in (
            lambda: kirimoji.split("本")[0],
            lambda: kirimoji.readings("本")[0],
            lambda: kirimoji.furigana("本")[0],
            lambda: kirimoji.words_at("本", 0)[0],
        ):
            one, again = make(), make()
            self.assertEqual(one, again)
            self.assertEqual(len({one, again}), 1)
            self.assertIn("本" if hasattr(one, "surface") else "start=0", repr(one))
            self.assertTrue(repr(one).startswith(type(one).__name__ + "("), repr(one))
        self.assertIn("reading=None", repr(kirimoji.furigana("の")[0]))

    def test_an_error_can_be_copied(self):
        # As it is when it comes back from another process.
        with self.assertRaises(kirimoji.KirimojiError) as caught:
            kirimoji.Model(b"")
        again = pickle.loads(pickle.dumps(caught.exception))
        self.assertEqual((again.code, str(again)), ("not-a-model", str(caught.exception)))

    def test_empty(self):
        self.assertEqual(kirimoji.split(""), [])
        self.assertEqual(kirimoji.read(""), "")

    def test_threads(self):
        model = kirimoji.Model.bundled()
        expected = model.read("今日は東京で映画を見ました。")
        said = []
        work = lambda: said.extend(model.read("今日は東京で映画を見ました。") for _ in range(200))
        threads = [threading.Thread(target=work) for _ in range(8)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(said, [expected] * 1600)


class Models(unittest.TestCase):
    def test_bundled(self):
        self.assertGreater(kirimoji.Model.bundled().words, kirimoji.Model.bundled("s").words)
        self.assertEqual(kirimoji.Model.bundled("m1").split("本")[0].reading, "ホン")

    def assertCode(self, code, call):
        with self.assertRaises(kirimoji.KirimojiError) as caught:
            call()
        self.assertEqual(caught.exception.code, code)

    def test_refused(self):
        self.assertCode("not-a-model", lambda: kirimoji.Model(b"not a model at all"))
        self.assertCode("not-a-model", lambda: kirimoji.Model(b""))
        self.assertCode("model-cut-short", lambda: kirimoji.Model(b"\x1f\x8b\x08\x00" + bytes(30)))
        self.assertCode("io", lambda: kirimoji.Model("no/such/file"))
        self.assertCode("bad-argument", lambda: kirimoji.Model.bundled("xl"))
        self.assertCode("bad-argument", lambda: kirimoji.split("本", units="middle"))
        self.assertCode("bad-argument", lambda: kirimoji.read("本", script="kanji"))
        self.assertCode("bad-argument", lambda: kirimoji.pos_name("名詞", "fr"))
        with self.assertRaises(TypeError):
            kirimoji.split(1)
        with self.assertRaises(UnicodeEncodeError):
            kirimoji.split("\ud800")

    def test_damaged_file(self):
        models = Path(__file__).resolve().parents[2] / "rust" / "models"
        if not (models / "s.bin.gz").exists():
            self.skipTest("no model file beside the tests")
        whole = (models / "s.bin.gz").read_bytes()
        self.assertGreater(kirimoji.Model(whole).words, 1000)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "s.bin.gz"
            path.write_bytes(whole)
            self.assertGreater(kirimoji.Model(path).words, 1000)
        self.assertCode("model-cut-short", lambda: kirimoji.Model(whole[: len(whole) // 2]))
        changed = bytearray(whole)
        changed[len(changed) // 2] ^= 1
        with self.assertRaises(kirimoji.KirimojiError):
            kirimoji.Model(bytes(changed))


def said_of(text):
    out = []
    for units in ("short", "long"):
        for w in kirimoji.split(text, units=units):
            known = "true" if w.known else "false"
            out.append(f"{w.surface}|{w.start}|{w.end}|{w.reading}|{w.base}|{w.pos}|{known}\x1f")
        out.append("\x1e")
        out.extend(kirimoji.read(text, units=units, script=s) + "\x1e" for s in ("hiragana", "katakana", "latin"))
        for p in kirimoji.furigana(text, units=units):
            out.append(f"{p.text}|{p.start}|{p.end}|{p.reading or ''}\x1f")
        out.append(f"\x1e{kirimoji.ruby_html(text, units=units)}\x1e")
    return "".join(out)


class AsTypeScript(unittest.TestCase):
    def test_vectors(self):
        path = os.environ.get("KIRIMOJI_VECTORS")
        if not path:
            self.skipTest("KIRIMOJI_VECTORS is not set")
        lines = Path(path).read_text().splitlines()
        self.assertGreater(len(lines), 3000)
        for line in lines:
            text, expected = (bytes.fromhex(field).decode() for field in line.split("\t"))
            self.assertEqual(said_of(text), expected, repr(text))


if __name__ == "__main__":
    unittest.main()
