"""Build per-branch evidence packs for the merge step (local research only; nothing here is published).

Reads the skill tree from src/data/tree.ts (via Node's built-in type stripping) and every extract in
research/extract/*.json, then writes research/extract/packs/<path>-<branch>.json with, for each tree
node, every extracted skill record whose name is in the node's `match` list, plus the source it came from.
Prints unmatched skill names so the tree's match lists can be extended.

  python research/tools/packs.py
"""
import collections
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXTRACT = ROOT / "research" / "extract"
OUT = EXTRACT / "packs"

CREATOR = {
    "yellowdude": ("yellowdude", "yt"),
    "focusedlucas": ("focusedlucas", "yt"),
    "gravitydefiancex-ig": ("gravitydefiancex", "ig"),
    "gravitydefiancex-yt": ("gravitydefiancex", "yt"),
}


def load_tree():
    js = "import('./src/data/tree.ts').then(m => process.stdout.write(JSON.stringify(m.TREE)))"
    out = subprocess.run(["node", "--input-type=module", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def norm(s):
    return " ".join(s.lower().replace("-", " ").split())


def main():
    tree = load_tree()
    by_name = collections.defaultdict(list)
    for node in tree:
        for m in node["match"]:
            by_name[norm(m)].append(node["id"])

    evidence = collections.defaultdict(list)
    unmatched = collections.Counter()
    extra = collections.defaultdict(list)  # level benchmarks / warm-ups per source, for the test & warm-up pages
    for f in sorted(EXTRACT.glob("*.json")):
        for rec in json.loads(f.read_text(encoding="utf-8")):
            if not rec.get("relevant"):
                continue
            creator, platform = CREATOR.get(rec.get("source"), (rec.get("source"), "yt"))
            src = {"creator": creator, "platform": platform, "id": rec.get("id"), "title": rec.get("title"), "kind": rec.get("kind")}
            if rec.get("level_benchmarks") or rec.get("warmup"):
                extra["records"].append({**src, "level_benchmarks": rec.get("level_benchmarks") or [], "warmup": rec.get("warmup") or [], "notes": rec.get("notes")})
            for sk in rec.get("skills") or []:
                ids = by_name.get(norm(sk.get("skill", "")))
                if not ids:
                    unmatched[sk.get("skill", "?")] += 1
                    continue
                for nid in ids:
                    evidence[nid].append({"src": src, "notes": rec.get("notes"), **{k: v for k, v in sk.items() if k != "path"}})

    OUT.mkdir(exist_ok=True)
    groups = collections.defaultdict(list)
    for node in tree:
        groups[(node["path"], node["branch"])].append(node)
    sizes = []
    for (path, branch), nodes in groups.items():
        pack = {
            "path": path,
            "branch": branch,
            "nodes": [{k: n.get(k) for k in ("id", "name", "tier", "prereqs", "pose", "risk", "aka")} for n in nodes],
            "evidence": {n["id"]: evidence.get(n["id"], []) for n in nodes},
        }
        dest = OUT / f"{path}-{branch}.json"
        dest.write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
        sizes.append((dest.name, sum(len(v) for v in pack["evidence"].values()), dest.stat().st_size // 1024))
    (OUT / "_extras.json").write_text(json.dumps(extra["records"], ensure_ascii=False, indent=1), encoding="utf-8")

    for name, n, kb in sorted(sizes):
        print(f"{name:28s} {n:4d} records {kb:5d} KB")
    print("empty nodes:", [n["id"] for n in tree if not evidence.get(n["id"])])
    print("unmatched:", ", ".join(f"{k} {v}" for k, v in unmatched.most_common()))


if __name__ == "__main__":
    main()
