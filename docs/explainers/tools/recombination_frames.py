"""Latent one-slot frames in the committed bundles, for docs/explainers/recombination.html.

A sentence's signature is its lexical tokens, each as (the lexemes it lists, the lexemes merged into them). Replacing
one token by a slot (its merged lexemes kept) gives a frame; a frame with two or more attested fillers is a variation
set the course already has. Prints, per course, the frames found and the share of sentences in at least one.

    python3 docs/explainers/tools/recombination_frames.py [out.json]   (from the repository root)
"""

import json
import sys
from collections import defaultdict
from pathlib import Path

BUNDLES = Path("apps/web/public/bundles")
COURSES = [
    ("es", "es-Latn/standard"),
    ("apc", "apc-Latn/arabizi"),
    ("sk", None),
    ("fa", None),
    ("hbo", None),
    ("mr", None),
    ("uz", "uz-Latn/standard"),
    ("yue", None),
    ("grc", None),
    ("bar", None),
]


def signature(sentence: dict, orthography: str | None) -> list[tuple[tuple[str, ...], tuple[str, ...]]]:
    form = sentence["forms"][orthography or next(iter(sentence["forms"]))]
    out = []
    for token in form["text"]["tokens"]:
        if token["kind"] != "lexical":
            continue
        lexemes = token.get("lexemes", [])
        base = tuple(lexeme["lexeme"] for lexeme in lexemes)
        merged = tuple(sorted(m for lexeme in lexemes for m in lexeme.get("merged", [])))
        out.append((base, merged))
    return out


def frames_of(sig: list) -> list[tuple]:
    return [(tuple(sig[:i]) + (("SLOT", merged),) + tuple(sig[i + 1 :]), base) for i, (base, merged) in enumerate(sig)]


def main() -> None:
    results = {}
    for course, orthography in COURSES:
        fillers: dict[tuple, set] = defaultdict(set)
        sentences = {}
        for path in (BUNDLES / course / "units").glob("*.json"):
            for sentence in json.loads(path.read_text())["sentences"]:
                sig = signature(sentence, orthography)
                sentences[sentence["id"]] = sig
                for frame, base in frames_of(sig):
                    fillers[frame].add(base)
        multi = {frame: bases for frame, bases in fillers.items() if len(bases) >= 2}
        in_a_frame = sum(1 for sig in sentences.values() if any(frame in multi for frame, _ in frames_of(sig)))
        results[course] = {
            "sentences": len(sentences),
            "frames": len(multi),
            "sentencesInAFrame": in_a_frame,
            "share": round(in_a_frame / len(sentences), 3),
            "meanFillers": round(sum(len(b) for b in multi.values()) / max(1, len(multi)), 2),
        }
        print(course, results[course])
    if len(sys.argv) > 1:
        Path(sys.argv[1]).write_text(json.dumps(results, indent=1))


if __name__ == "__main__":
    main()
