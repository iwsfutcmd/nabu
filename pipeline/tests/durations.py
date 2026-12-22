"""Writes tests/durations.json, each test's time (setup, call and teardown) for the tests of a
second or more, from pytest's `--durations` lines: the pipeline jobs' logs of a CI run, read from
stdin. CI's runners split the suite by it (schedule.split). Run when one runner takes far longer
than the other:
    gh run view <run> --log | uv run python tests/durations.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

#: schedule.DURATIONS (run as a script, this file imports nothing of its package).
DURATIONS = Path(__file__).with_name("durations.json")

LINE = re.compile(r"(\d+\.\d+)s (setup|call|teardown) +(tests/\S+)")
#: Shorter tests are left out: `split` counts them as schedule.UNKNOWN and they alternate.
FROM = 1.0


def main() -> None:
    times: dict[str, float] = {}
    for text in sys.stdin:
        m = LINE.search(text)
        if m:
            times[m[3]] = times.get(m[3], 0.0) + float(m[1])
    if not times:
        raise SystemExit("no pytest --durations lines on stdin")
    kept = {k: round(v, 1) for k, v in sorted(times.items()) if v >= FROM}
    DURATIONS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(kept)} tests written to {DURATIONS}")


if __name__ == "__main__":
    main()
