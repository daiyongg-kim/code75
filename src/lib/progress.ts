// Progress kept in this browser: solved problems and saved code, each with a timestamp so a
// signed-in browser can merge with the server (see sync.ts). Changes are announced with a
// `code75:local-change` event; sync.ts pushes them when signed in.
const SOLVED = 'code75:solved'
const SOLVED_AT = 'code75:solved-at'
const CODE_AT = 'code75:code-at'
const codeKey = (slug: string) => `code75:code:${slug}`

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

function announce(slug: string, kind: 'code' | 'solved') {
  window.dispatchEvent(new CustomEvent('code75:local-change', { detail: { slug, kind } }))
}

export const getSolved = () => new Set(read<string[]>(SOLVED, []))
export const getSolvedTimes = () => read<Record<string, number>>(SOLVED_AT, {})
export const getCodeTimes = () => read<Record<string, number>>(CODE_AT, {})

function setSolved(slug: string, at: number) {
  const solved = getSolved()
  const times = getSolvedTimes()
  solved.add(slug)
  if (!times[slug] || times[slug] > at) times[slug] = at
  write(SOLVED, [...solved])
  write(SOLVED_AT, times)
}

function setCode(slug: string, code: string, at: number) {
  const times = getCodeTimes()
  times[slug] = at
  write(CODE_AT, times)
  if (code) write(codeKey(slug), code)
  else {
    try {
      localStorage.removeItem(codeKey(slug))
    } catch {}
  }
}

export function markSolved(slug: string) {
  setSolved(slug, Date.now())
  announce(slug, 'solved')
}

export const loadCode = (slug: string) => read<string | null>(codeKey(slug), null) || null
export function saveCode(slug: string, code: string) {
  if (code === loadCode(slug)) return
  setCode(slug, code, Date.now())
  announce(slug, 'code')
}
// Reset to starter. Recorded as an empty save so other devices pick up the reset too.
export function clearCode(slug: string) {
  setCode(slug, '', Date.now())
  announce(slug, 'code')
}

// Local state in the shape the API's /sync takes.
export function snapshot() {
  const solvedTimes = getSolvedTimes()
  const solved: Record<string, number> = {}
  for (const slug of getSolved()) solved[slug] = solvedTimes[slug] || 1
  const code: Record<string, { code: string; at: number }> = {}
  for (const [slug, at] of Object.entries(getCodeTimes())) code[slug] = { code: loadCode(slug) ?? '', at }
  return { solved, code }
}

// Apply server state without announcing (these changes came from the server).
export function applyRemote(remote: { solved: Record<string, number>; code: Record<string, { code: string; at: number }> }) {
  for (const [slug, at] of Object.entries(remote.solved)) setSolved(slug, at)
  const times = getCodeTimes()
  for (const [slug, entry] of Object.entries(remote.code)) {
    if (!times[slug] || times[slug] < entry.at) setCode(slug, entry.code, entry.at)
  }
}
