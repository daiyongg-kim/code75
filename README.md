# leetcode.daiyongkim.com

Open the site → land on today's [LeetCode Daily Coding Challenge](https://leetcode.com/problemset/).

## How it works

LeetCode only exposes the daily problem through its GraphQL endpoint, which a
browser can't call directly (no CORS). So a GitHub Actions cron does it
server-side once an hour, and `scripts/build.mjs` bakes the answer into a static
`dist/index.html` that redirects instantly. Nothing runs at request time.

If the cron is late (the page was built for a previous UTC day), the page falls
back to `https://leetcode.com/problemset/`, which always shows the current daily.

## Local check

```bash
node scripts/build.mjs && open dist/index.html
```

## Setup notes

- GitHub Pages source: **GitHub Actions** (Settings → Pages)
- Custom domain `leetcode.daiyongkim.com` — served via the `CNAME` file written
  by the build
- DNS (GoDaddy): `CNAME  leetcode  →  daiyongg-kim.github.io`
