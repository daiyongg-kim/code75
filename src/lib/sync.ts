// Optional GitHub sign-in: when signed in, progress and code sync through the Code 75 API
// (worker/) so they follow you across devices. Signed out, everything stays in this browser.
import { applyRemote, loadCode, getCodeTimes, snapshot } from './progress'

export const API = (import.meta.env.PUBLIC_API_URL as string | undefined) ?? 'https://leetcode-api.thedailyutils.com'
const TOKEN = 'code75:session'
const USER = 'code75:user'

export interface Account { login: string; avatar: string | null }

const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const set = (k: string, v: string | null) => {
  try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {}
}

export const token = () => get(TOKEN)
export function account(): Account | null {
  try { return token() ? JSON.parse(get(USER) || 'null') : null } catch { return null }
}

function changed() {
  window.dispatchEvent(new Event('code75:account'))
}

export function signIn() {
  location.href = `${API}/auth/login?return=${encodeURIComponent(location.href.split('#')[0])}`
}

export async function signOut() {
  const t = token()
  set(TOKEN, null)
  set(USER, null)
  changed()
  if (t) fetch(`${API}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${t}` } }).catch(() => {})
}

async function call(path: string, init: RequestInit = {}) {
  const t = token()
  if (!t) return null
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
  })
  if (res.status === 401) {
    // Session expired or revoked elsewhere.
    set(TOKEN, null)
    set(USER, null)
    changed()
    return null
  }
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json()
}

export async function syncAll() {
  const data = await call('/sync', { method: 'POST', body: JSON.stringify(snapshot()) })
  if (!data) return
  set(USER, JSON.stringify({ login: data.login, avatar: data.avatar }))
  applyRemote(data)
  changed()
  window.dispatchEvent(new Event('code75:synced'))
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()
function pushCode(slug: string) {
  clearTimeout(timers.get(slug))
  timers.set(slug, setTimeout(() => {
    timers.delete(slug)
    const at = getCodeTimes()[slug]
    if (at) call(`/progress/${slug}`, { method: 'PUT', body: JSON.stringify({ code: loadCode(slug) ?? '', at }) }).catch(() => {})
  }, 1500))
}

let started = false
export function startSync() {
  if (started) return
  started = true

  // Coming back from GitHub: the API hands the session token over in the URL fragment.
  const m = location.hash.match(/code75_token=([A-Za-z0-9_-]+)/)
  if (m) {
    set(TOKEN, m[1])
    history.replaceState(null, '', location.pathname + location.search)
  }

  window.addEventListener('code75:local-change', (e) => {
    if (!token()) return
    const { slug, kind } = (e as CustomEvent).detail
    if (kind === 'solved') call(`/progress/${slug}`, { method: 'PUT', body: JSON.stringify({ solved: true }) }).catch(() => {})
    else pushCode(slug)
  })
  // Flush pending code saves when leaving the page.
  window.addEventListener('pagehide', () => {
    const t = token()
    if (!t) return
    for (const [slug, timer] of timers) {
      clearTimeout(timer)
      const at = getCodeTimes()[slug]
      if (at) fetch(`${API}/progress/${slug}`, {
        method: 'PUT',
        keepalive: true,
        headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: loadCode(slug) ?? '', at }),
      }).catch(() => {})
    }
    timers.clear()
  })

  if (token()) syncAll().catch(() => {})
}
