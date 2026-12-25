"""usage: run.py tokens|speed|first|memory "<system>" <work folder>"""

import json
import sys
import time
from pathlib import Path

from systems import SYSTEMS


def timed(run, texts):
    start = time.perf_counter()
    count = 0
    for text in texts:
        # Surface, reading and dictionary form of every word are asked for, as a program that wants readings does.
        count += len(run(text))
    return time.perf_counter() - start, count


def main():
    what, name, work = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    if what == "first":
        start = time.perf_counter()
        words = SYSTEMS[name]()("今日は東京で友達と映画を見ました。")
        print(json.dumps({"ms": 1000 * (time.perf_counter() - start), "words": len(words)}))
        return
    texts = json.loads((work / "texts.json").read_text())
    if what == "memory":
        import resource

        if name != "nothing":
            run = SYSTEMS[name]()
            done = 0
            for text in texts["long"]:
                run(text)
                done += len(text)
                if done >= 100_000:
                    break
        peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        print(json.dumps({"total": peak if sys.platform == "darwin" else peak * 1024}))
        return
    run = SYSTEMS[name]()
    if what == "tokens":
        out = {key: [run(text) for text in texts[key]] for key in ("gsd-test", "pud", "knbc", "whole", "everyday")}
        if name.startswith("kirimoji"):
            # A package that reads a whole text itself is asked for that, as compare/whole.mjs asks.
            import kirimoji

            model = kirimoji.Model.bundled(name[name.index("(") + 1 : -1])
            out["read"] = [model.read(text) for text in texts["whole"]]
        (work / f"tokens-{name}.json").write_text(json.dumps(out, ensure_ascii=False))
    else:
        best = {}
        for key in ("long", "short"):
            characters = sum(map(len, texts[key]))
            seconds = min(timed(run, texts[key])[0] for _ in range(7))
            best[key] = round(characters / seconds)
        print(json.dumps(best))


main()
