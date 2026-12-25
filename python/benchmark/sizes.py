"""What each package takes to download and on disk, with its dependencies and the dictionary it needs.
usage: sizes.py <work folder>   (in the environment that has requirements.txt installed)"""

import json
import os
import subprocess
import sys
import tempfile
from importlib.metadata import distribution
from pathlib import Path

work = Path(sys.argv[1])
data = Path(os.environ["BENCH_DATA"])
lindera = Path(os.environ["KIRIMOJI_DATA"])


def installed(name):
    files = distribution(name).files or []
    return sum(Path(f.locate()).stat().st_size for f in files if f.suffix != ".pyc" and Path(f.locate()).is_file())


def downloaded(requirement):
    with tempfile.TemporaryDirectory() as folder:
        command = [sys.executable, "-m", "pip", "download", "--no-deps", "-q", "-d", folder, requirement]
        subprocess.run(command, check=True, capture_output=True)
        return sum(f.stat().st_size for f in Path(folder).iterdir())


def folder(path):
    return sum(f.stat().st_size for f in path.rglob("*") if f.is_file())


def size(path):
    return path.stat().st_size


vaporetto = data / "vaporetto"
vibrato = data / "vibrato"
# name: the packages from PyPI, then the files fetched elsewhere as (downloaded, on disk).
SETS = {
    "kirimoji": (["kirimoji"], []),
    "SudachiPy (core)": (["SudachiPy", "SudachiDict-core"], []),
    "fugashi + unidic-lite": (["fugashi", "unidic-lite"], []),
    "Janome": (["Janome"], []),
    "Vaporetto": (["vaporetto"], [(size(next(vaporetto.glob("*.tar.xz"))), size(vaporetto / "model.bin"))]),
}
for label, name in (
    ("IPADIC", "ipadic-mecab-2_7_0"),
    ("UniDic 2.1.2", "unidic-mecab-2_1_2"),
    ("BCCWJ+UniDic compact", "bccwj-suw+unidic-cwj-3_1_1-extracted+compact"),
):
    SETS[f"vibrato ({label})"] = (["vibrato"], [(size(vibrato / f"{name}.tar.xz"), size(vibrato / f"{name}.dic"))])
for label in ("IPADIC", "UniDic"):
    # The dictionaries are those lindera publishes with its releases, as fetched for the repository's own comparison.
    on_disk = folder(lindera / f"lindera-{label.lower()}")
    SETS[f"lindera ({label})"] = (["lindera"], [(size(lindera / f"lindera-{label.lower()}.zip"), on_disk)])

versions = {}
out = {}
for name, (packages, extra) in SETS.items():
    disk = sum(map(installed, packages))
    download = 0
    for package in packages:
        if package == "kirimoji":
            download += size(Path(os.environ["KIRIMOJI_WHEEL"]))
        else:
            download += downloaded(f"{package}=={distribution(package).version}")
        versions[package] = distribution(package).version
    disk += sum(on for _, on in extra)
    download += sum(down for down, _ in extra)
    out[name] = {"download": download, "installed": disk}
out["versions"] = versions
(work / "sizes.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
