"""usage: run.py <work folder>   after `cargo build --release` here. Writes <work>/measured-rust.json.

``BENCH_DATA`` is the folder python/benchmark/fetch.sh filled; ``KIRIMOJI_DATA`` the repository's ``data/``."""

import json
import os
import subprocess
import sys
from pathlib import Path

work = Path(sys.argv[1])
here = Path(__file__).resolve().parent
program = Path(os.environ.get("CARGO_TARGET_DIR", here / "target")) / "release" / "kirimoji-benchmark"
data = Path(os.environ["BENCH_DATA"])
repository = Path(os.environ["KIRIMOJI_DATA"])
models = here.parents[1] / "models"

SYSTEMS = {f"kirimoji ({m})": ("kirimoji", models / f"{m}.bin.gz") for m in ("m", "m1", "s")}
for label, name in (
    ("IPADIC", "ipadic-mecab-2_7_0"),
    ("UniDic 2.1.2", "unidic-mecab-2_1_2"),
    ("BCCWJ+UniDic compact", "bccwj-suw+unidic-cwj-3_1_1-extracted+compact"),
):
    SYSTEMS[f"vibrato ({label})"] = ("vibrato", data / "vibrato" / f"{name}.dic")
SYSTEMS["Vaporetto"] = ("vaporetto", data / "vaporetto" / "model.bin")
SYSTEMS["lindera (IPADIC)"] = ("lindera", repository / "lindera-ipadic")
SYSTEMS["lindera (UniDic)"] = ("lindera", repository / "lindera-unidic")


def run(what, name, timed=False):
    system, path = SYSTEMS[name]
    command = [str(program), system, what, str(work / "texts.json"), str(path)]
    if timed:
        command = ["/usr/bin/time", "-l", *command]
    done = subprocess.run(command, capture_output=True, text=True, check=True)
    if not timed:
        return json.loads(done.stdout)
    line = next(line for line in done.stderr.splitlines() if "peak memory footprint" in line)
    return int(line.split()[0])


results = {name: run("speed", name) for name in SYSTEMS}
for _ in range(5):
    for name in SYSTEMS:
        ms = run("first", name)["ms"]
        results[name]["first"] = min(ms, results[name].get("first", ms))
for name in SYSTEMS:
    results[name]["memory"] = sorted(run("memory", name, timed=True) for _ in range(3))[1]
results["load average"] = os.getloadavg()
(work / "measured-rust.json").write_text(json.dumps(results, indent=1))
print(json.dumps(results, indent=1))
