// Per-browser progress: solved problems and saved code. No account, no server.
const SOLVED = 'code75:solved'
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

export const getSolved = () => new Set(read<string[]>(SOLVED, []))

export function markSolved(slug: string) {
  const solved = getSolved()
  solved.add(slug)
  write(SOLVED, [...solved])
}

export const loadCode = (slug: string) => read<string | null>(codeKey(slug), null)
export const saveCode = (slug: string, code: string) => write(codeKey(slug), code)
export function clearCode(slug: string) {
  try {
    localStorage.removeItem(codeKey(slug))
  } catch {}
}
