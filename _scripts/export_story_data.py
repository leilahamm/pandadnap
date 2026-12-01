"""Seed of src/story/export.py: builds the site data that comes straight from the raw dataset.

Usage (from the site root):
    python3 _scripts/export_story_data.py <path/to/newyorker_caption_contest>

Writes _data/slot.json: captions from the middle of their contest's ranking
(45th-55th percentile, at least 20 votes), used by the slot machine in chapter 1.
"""
import csv
import json
import random
import sys
from pathlib import Path

MIN_VOTES = 20
EXCLUDED = {591, 592, 599, 600, 644, 647, 656}
N_CAPTIONS = 60
SEED = 77


def main(root: Path) -> None:
    pool = []
    for path in sorted((root / "data").glob("*.csv")):
        contest = int(path.stem)
        if contest in EXCLUDED:
            continue
        with path.open(newline="", encoding="utf-8") as f:
            rows = [r for r in csv.DictReader(f) if r["votes"] and int(r["votes"]) >= MIN_VOTES]
        n = len(rows)
        if n < 100:
            continue
        rows.sort(key=lambda r: float(r["mean"]), reverse=True)
        for i, r in enumerate(rows):
            if 0.45 <= i / n <= 0.55:
                pool.append({
                    "contest": contest,
                    "text": r["caption"].strip(),
                    "mean": round(float(r["mean"]), 2),
                    "votes": int(r["votes"]),
                    "rank_pct": round(100 * i / n),
                })
    random.Random(SEED).shuffle(pool)
    out = Path(__file__).resolve().parent.parent / "_data" / "slot.json"
    out.write_text(json.dumps({"mock": False, "min_votes": MIN_VOTES, "captions": pool[:N_CAPTIONS]}, ensure_ascii=False, indent=1))
    print(f"{len(pool)} median captions found, {min(N_CAPTIONS, len(pool))} written to {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
