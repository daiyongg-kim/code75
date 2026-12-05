# Code 75 — leetcode.daiyongkim.com (leetcode.thedailyutils.com redirects here)

Practice the LeetCode 75 study plan in Python, in the browser. Static Astro site;
user code runs in a Pyodide Web Worker, progress lives in localStorage. Unofficial —
statements and tests are written for this site and each problem links to the original.

## Layout

```
src/lib/catalog.ts          all 75 problems (number, slug, title, difficulty, category)
src/problems/<slug>/
  description.md            statement (our own words)
  meta.json                 fn, kind, params, hints, compare, arg, argTypes, returnType
  starter.py                signature only
  reference.py              answer key — computes expected values, never shipped
  tests.json                {"cases": [{"args": [...], "expected": ..., "public": true}]}
src/runner/harness.py       judge (shared by the browser worker and scripts/gen-tests.py)
src/runner/worker.ts        Pyodide worker; client.ts kills it on timeout
src/components/Admin.tsx    /admin/ editor (GitHub token → commits problem files)
```

A problem is playable once its folder exists. `kind`: `return` (compare the return
value), `inplace` (compare argument `arg` after the call), `inplace_prefix`
(`arg[:returned_length]`), `design` (args = `[ops, params]`, LeetCode style).
`argTypes`/`returnType` of `ListNode`/`TreeNode` convert from/to level-order arrays.

## Commands

```bash
npm run dev            # local site
npm run fill           # fill missing "expected" from reference.py
npm run check          # reference passes all tests, starter does not (CI runs this)
npm run build
```

## Admin

`/admin/` edits a problem in the browser and commits it to `main` (the Pages deploy
follows in ~1–2 min). Needs a fine-grained GitHub token with **Contents: read & write**
on this repo only; it is stored in that browser's localStorage. "Fill"/"Check" run the
reference with the same judge before saving, and CI re-checks before deploying.

## Hosting

GitHub Pages (Actions). Custom domain from `public/CNAME`.
