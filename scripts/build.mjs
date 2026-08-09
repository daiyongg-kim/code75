// Fetches today's LeetCode Daily Coding Challenge and generates a static
// redirect page into dist/. Run by GitHub Actions on an hourly cron.
import { mkdir, writeFile } from 'node:fs/promises'

const QUERY = `query {
  activeDailyCodingChallengeQuestion {
    date
    link
    question { title titleSlug difficulty }
  }
}`

async function fetchDaily() {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      Referer: 'https://leetcode.com/',
    },
    body: JSON.stringify({ query: QUERY }),
  })
  if (!res.ok) throw new Error(`LeetCode GraphQL ${res.status}`)
  const json = await res.json()
  const daily = json?.data?.activeDailyCodingChallengeQuestion
  if (!daily?.link) throw new Error(`Unexpected payload: ${JSON.stringify(json).slice(0, 300)}`)
  return daily
}

// Retry a few times — leetcode.com occasionally rate-limits CI runners.
async function fetchDailyWithRetry(attempts = 4) {
  let lastErr
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetchDaily()
    } catch (err) {
      lastErr = err
      console.error(`attempt ${i + 1} failed: ${err.message}`)
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)))
    }
  }
  throw lastErr
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function page({ date, url, title, difficulty }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LeetCode Daily → ${esc(title)}</title>
<meta name="robots" content="noindex">
<meta name="description" content="Jumps straight to today's LeetCode Daily Coding Challenge.">
<link rel="canonical" href="${esc(url)}">
<meta http-equiv="refresh" content="0; url=${esc(url)}">
<style>
  :root { color-scheme: dark }
  body { margin:0; min-height:100vh; display:grid; place-items:center;
         background:#1a1a1a; color:#eff1f6;
         font:16px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif }
  a { color:#ffa116 }
</style>
</head>
<body>
  <p>Redirecting to <a id="link" href="${esc(url)}">${esc(title)}</a> (${esc(difficulty)})…</p>
<script>
  // Baked at build time (UTC date of the challenge this page was generated for).
  var BUILT_FOR = ${JSON.stringify(date)};
  var TARGET = ${JSON.stringify(url)};
  // LeetCode rolls the daily at 00:00 UTC. If the cron hasn't rebuilt this page
  // yet, don't send people to yesterday's problem — fall back to the problemset
  // page, which always surfaces the current daily.
  var todayUTC = new Date().toISOString().slice(0, 10);
  var dest = todayUTC > BUILT_FOR ? 'https://leetcode.com/problemset/' : TARGET;
  document.getElementById('link').href = dest;
  location.replace(dest);
</script>
</body>
</html>
`
}

const daily = await fetchDailyWithRetry()
const url = `https://leetcode.com${daily.link}`
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', page({
  date: daily.date,
  url,
  title: daily.question.title,
  difficulty: daily.question.difficulty,
}))
await writeFile('dist/CNAME', 'leetcode.daiyongkim.com\n')
await writeFile('dist/.nojekyll', '')
console.log(`built ${daily.date}: ${daily.question.title} (${daily.question.difficulty}) -> ${url}`)
