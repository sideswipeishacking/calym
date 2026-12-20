"""Build delta packs for a patch pass (local research only; nothing here is published).

For every content file src/data/content/<path>-<branch>.json that already exists, compare it with its evidence pack
research/extract/packs/<path>-<branch>.json and keep, per skill, only the evidence records whose source video is not
yet cited in that skill's `sources`. Writes research/extract/packs/delta/<path>-<branch>.json and prints the counts.
Run packs.py first.

  python research/tools/delta.py [cali|gym]
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "src" / "data" / "content"
PACKS = ROOT / "research" / "extract" / "packs"
OUT = PACKS / "delta"


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    OUT.mkdir(exist_ok=True)
    total = 0
    for f in sorted(CONTENT.glob("*.json")):
        if only and not f.name.startswith(only + "-"):
            continue
        pack_file = PACKS / f.name
        if not pack_file.exists():
            continue
        content = json.loads(f.read_text(encoding="utf-8"))
        pack = json.loads(pack_file.read_text(encoding="utf-8"))
        delta = {}
        for sid, records in pack["evidence"].items():
            cited = {(s["creator"], s["id"]) for s in content.get(sid, {}).get("sources", [])}
            new = [r for r in records if (r["src"]["creator"], r["src"]["id"]) not in cited]
            if new:
                delta[sid] = new
        n = sum(len(v) for v in delta.values())
        total += n
        (OUT / f.name).write_text(json.dumps({"path": pack["path"], "branch": pack["branch"], "evidence": delta},
                                             ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{f.name:24} {n:4} new records in {len(delta)} skills")
    print("total", total)


if __name__ == "__main__":
    main()
