#!/usr/bin/env python3
"""Fill and verify problem tests.

Each problem lives in src/problems/<slug>/:
  meta.json        fn, kind, params, hints, compare, ...
  description.md   statement (written for this site)
  starter.py       signature only
  reference.py     reference solution (repo only, never shipped to the page)
  tests.json       {"cases": [{"args": [...], "expected": ..., "public": bool}]}

  --fill    compute "expected" with reference.py for cases that don't have one
  --force   with --fill: recompute every case
  --check   reference passes every case; the untouched starter does not
"""
import argparse
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROBLEMS = ROOT / "src" / "problems"

spec = importlib.util.spec_from_file_location("harness", ROOT / "src" / "runner" / "harness.py")
harness = importlib.util.module_from_spec(spec)
spec.loader.exec_module(harness)

SPEC_KEYS = ("fn", "kind", "arg", "argTypes", "returnType", "compare")


def build_spec(meta, cases):
    return {**{k: meta[k] for k in SPEC_KEYS if k in meta}, "cases": cases}


def load(slug_dir):
    meta = json.loads((slug_dir / "meta.json").read_text())
    tests = json.loads((slug_dir / "tests.json").read_text())
    return meta, tests


def fill(slug_dir, force):
    meta, tests = load(slug_dir)
    missing = sum(force or "expected" not in c for c in tests["cases"])
    out = json.loads(harness.fill((slug_dir / "reference.py").read_text(),
                                  json.dumps(build_spec(meta, tests["cases"])), force))
    if "error" in out:
        raise SystemExit(f"{slug_dir.name}: reference failed\n{out['error']}")
    tests["cases"] = out["cases"]
    (slug_dir / "tests.json").write_text(json.dumps(tests, indent=1) + "\n")
    return missing


def check(slug_dir):
    meta, tests = load(slug_dir)
    problems = []
    if not any(c.get("public") for c in tests["cases"]):
        problems.append("no public example")
    if any("expected" not in c for c in tests["cases"]):
        problems.append("cases missing expected (run --fill)")
        return problems
    spec = json.dumps(build_spec(meta, tests["cases"]))
    ref = json.loads(harness.run((slug_dir / "reference.py").read_text(), spec, "all"))
    if "error" in ref:
        problems.append("reference does not compile: " + ref["error"])
    else:
        bad = [r["index"] for r in ref["results"] if not r["ok"]]
        if bad:
            problems.append(f"reference fails cases {bad}")
    starter = json.loads(harness.run((slug_dir / "starter.py").read_text(), spec, "all"))
    if "error" in starter:
        problems.append("starter does not compile: " + starter["error"])
    elif all(r["ok"] for r in starter["results"]):
        problems.append("starter already passes every case")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fill", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("slugs", nargs="*")
    a = ap.parse_args()
    dirs = sorted(d for d in PROBLEMS.iterdir() if (d / "meta.json").exists())
    if a.slugs:
        dirs = [d for d in dirs if d.name in a.slugs]
    failed = 0
    for d in dirs:
        if a.fill:
            n = fill(d, a.force)
            if n:
                print(f"{d.name}: filled {n}")
        if a.check:
            issues = check(d)
            failed += bool(issues)
            cases = len(json.loads((d / "tests.json").read_text())["cases"])
            print(f"{'FAIL' if issues else 'ok  '} {d.name} ({cases} cases)" + "".join(f"\n     - {i}" for i in issues))
    if a.check:
        print(f"\n{len(dirs) - failed}/{len(dirs)} problems ok")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
