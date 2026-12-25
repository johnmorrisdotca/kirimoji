"""Speed, time to the first words and memory of every package, each in a process of its own, in turns.
usage: measure.py <work folder>"""

import json
import os
import subprocess
import sys
from pathlib import Path

from systems import SYSTEMS

work = Path(sys.argv[1])
here = Path(__file__).parent


def run(what, name):
    command = [sys.executable, str(here / "run.py"), what, name, str(work)]
    if what == "memory" and sys.platform == "darwin":
        # "peak memory footprint" counts the process's own memory and leaves out clean pages of files.
        done = subprocess.run(["/usr/bin/time", "-l", *command], capture_output=True, text=True, check=True)
        out = json.loads(done.stdout)
        line = next(line for line in done.stderr.splitlines() if "peak memory footprint" in line)
        out["private"] = int(line.split()[0])
        return out
    return json.loads(subprocess.run(command, capture_output=True, text=True, check=True).stdout)


results = {name: {} for name in SYSTEMS}
for name in SYSTEMS:
    results[name].update(run("speed", name))
for _ in range(5):
    for name in SYSTEMS:
        ms = run("first", name)["ms"]
        results[name]["first"] = min(ms, results[name].get("first", ms))
nothing = [run("memory", "nothing") for _ in range(3)]
for name in SYSTEMS:
    three = sorted((run("memory", name) for _ in range(3)), key=lambda one: one["total"])
    for key in three[1]:
        results[name][f"memory_{key}"] = three[1][key] - min(one[key] for one in nothing)
results["load average"] = os.getloadavg()
(work / "measured.json").write_text(json.dumps(results, indent=1))
print(json.dumps(results, indent=1))
