#!/usr/bin/env python3
"""Verify feature IDs, statuses, and summary counts across docs/00-feature-map.md and README.md."""

from collections import Counter
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[4]
FEATURE_MAP = ROOT / "docs" / "00-feature-map.md"
README = ROOT / "README.md"

VALID_STATUSES = {
    "ชัดระดับแนวคิด",
    "ต้องทำสูตร",
    "เสนอเพิ่ม",
    "ยังไม่กลม",
    "ยังไม่จบ",
}


def main() -> int:
    fm_text = FEATURE_MAP.read_text(encoding="utf-8")
    rm_text = README.read_text(encoding="utf-8")

    fm_rows = re.findall(r"^\| ([A-Z]\d+) \| .*? \| `([^`]+)` \|", fm_text, re.M)
    rm_rows = re.findall(r"^\| ([A-Z]\d+) \| .*? \| [^`]*`([^`]+)` \|", rm_text, re.M)

    if not fm_rows:
        print("ERROR: No feature rows found in docs/00-feature-map.md", file=sys.stderr)
        return 1

    bad_fm = [(fid, st) for fid, st in fm_rows if st not in VALID_STATUSES]
    if bad_fm:
        print(f"ERROR: Invalid statuses in feature map: {bad_fm}", file=sys.stderr)
        return 1

    if fm_rows != rm_rows:
        print("ERROR: Feature rows mismatch between docs/00-feature-map.md and README.md", file=sys.stderr)
        print(f"  Feature Map count: {len(fm_rows)}", file=sys.stderr)
        print(f"  README count:      {len(rm_rows)}", file=sys.stderr)
        fm_set = set(fm_rows)
        rm_set = set(rm_rows)
        if fm_set - rm_set:
            print(f"  Only in Feature Map: {sorted(fm_set - rm_set)}", file=sys.stderr)
        if rm_set - fm_set:
            print(f"  Only in README:      {sorted(rm_set - fm_set)}", file=sys.stderr)
        return 1

    counts = Counter(st for _, st in fm_rows)
    total = len(fm_rows)

    total_match = re.search(r"ทั้งหมด\s+\*\*(\d+)\s+ระบบย่อย\*\*", rm_text)
    if not total_match or int(total_match.group(1)) != total:
        found = total_match.group(1) if total_match else "missing"
        print(f"ERROR: README total count is {found}, expected {total}", file=sys.stderr)
        return 1

    for status in VALID_STATUSES:
        m = re.search(rf"\|\s*[^|]*`{re.escape(status)}`\s*\|\s*\*\*(\d+)\*\*\s*\|", rm_text)
        if not m or int(m.group(1)) != counts[status]:
            found = m.group(1) if m else "missing"
            print(f"ERROR: README summary for '{status}' is {found}, expected {counts[status]}", file=sys.stderr)
            return 1

    # Verify doc links referenced in README exist on disk
    for link in re.findall(r"\]\((docs/[^)#]+)\)", rm_text):
        if not (ROOT / link).exists():
            print(f"ERROR: Broken doc link in README.md: {link}", file=sys.stderr)
            return 1

    print(f"OK: {total} features verified across Feature Map and README ({dict(counts)})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
