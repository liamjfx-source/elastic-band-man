#!/usr/bin/env python3
"""BW-CRAFT-01 — smoke that Node registry tests still pass."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    for script in ("tests/crafting_logic.js", "tests/crafting_registry.test.js"):
        proc = subprocess.run(["node", script], cwd=ROOT, capture_output=True, text=True)
        if proc.returncode != 0:
            sys.stderr.write(proc.stdout + proc.stderr)
            return proc.returncode
        print(proc.stdout.strip().splitlines()[-1])
    print("BW-CRAFT-01 crafting_audit.py PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
