// Code 75 API: GitHub sign-in and per-user progress sync.
//
//   GET  /auth/login?return=<page url>   → GitHub authorize
//   GET  /auth/callback                  → back to <page url>#code75_token=<token>
//   POST /auth/logout                    (Bearer)
//   GET  /me                             (Bearer) → { login, avatar }
//   POST /sync                           (Bearer) { solved: {slug: ms}, code: {slug: {code, at}} } → merged state
//   PUT  /progress/:slug                 (Bearer) { code?, at?, solved? }
//
// Tokens travel in the Authorization header, not cookies, so the static site can live on any
// allowed origin without third-party cookie trouble.

const SESSION_DAYS = 365
const MAX_CODE = 64 * 1024
const SLUG = /^[a-z0-9-]{1,80}$/

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin')
    const allowed = allowedOrigins(env)
    const cors = origin && allowed.includes(origin)
      ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
      : {}

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '86400',
        },
      })
    }

    try {
      const res = await route(request, env, url, allowed)
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v)
      return res
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status, cors)
      console.error(err)
      return json({ error: 'Server error' }, 500, cors)
    }
  },
}

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function allowedOrigins(env) {
  return env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  })
}

async function route(request, env, url, allowed) {
  const { pathname } = url
  const method = request.method

  if (pathname === '/auth/login' && method === 'GET') return login(env, url, allowed)
  if (pathname === '/auth/callback' && method === 'GET') return callback(request, env, url, allowed)
  if (pathname === '/auth/logout' && method === 'POST') return logout(request, env)
  if (pathname === '/me' && method === 'GET') {
    const user = await auth(request, env)
    return json({ login: user.login, avatar: user.avatar })
  }
  if (pathname === '/sync' && method === 'POST') return sync(request, env)
  const m = pathname.match(/^\/progress\/([^/]+)$/)
  if (m && method === 'PUT') return putProgress(request, env, m[1])
  if (pathname === '/' && method === 'GET') {
    // The site shows "Sign in" only when this answers ok, so report not-ready until OAuth is configured.
    const ready = Boolean(env.GITHUB_CLIENT_SECRET) && env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_ID !== 'REPLACE_ME'
    return json({ ok: Boolean(ready) }, ready ? 200 : 503)
  }
  throw new HttpError(404, 'Not found')
}

// ---------- auth ----------

function returnTarget(raw, allowed) {
  try {
    const target = new URL(raw)
    if (allowed.includes(target.origin)) {
      target.hash = ''
      return target.toString()
    }
  } catch {}
  return null
}

function login(env, url, allowed) {
  const back = returnTarget(url.searchParams.get('return') || '', allowed)
  if (!back) throw new HttpError(400, 'Bad return URL')
  const state = randomToken(16)
  const gh = new URL('https://github.com/login/oauth/authorize')
  gh.searchParams.set('client_id', env.GITHUB_CLIENT_ID)
  gh.searchParams.set('redirect_uri', `${url.origin}/auth/callback`)
  gh.searchParams.set('state', state)
  gh.searchParams.set('allow_signup', 'true')
  // No scope: public profile only.
  const cookie = `code75_oauth=${state}.${btoa(back)}; Path=/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
  return new Response(null, { status: 302, headers: { Location: gh.toString(), 'Set-Cookie': cookie } })
}

async function callback(request, env, url, allowed) {
  const cookie = (request.headers.get('Cookie') || '').match(/code75_oauth=([^;]+)/)
  const [state, encoded] = cookie ? cookie[1].split('.') : []
  const back = encoded ? returnTarget(atob(encoded), allowed) : null
  if (!state || !back || url.searchParams.get('state') !== state) {
    throw new HttpError(400, 'Sign-in expired. Go back and try again.')
  }
  const clear = 'code75_oauth=; Path=/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=0'
  const code = url.searchParams.get('code')
  if (!code) {
    // User pressed Cancel on GitHub.
    return new Response(null, { status: 302, headers: { Location: back, 'Set-Cookie': clear } })
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/auth/callback`,
    }),
  })
  const tokenJson = await tokenRes.json()
  if (!tokenJson.access_token) throw new HttpError(502, 'GitHub sign-in failed')

  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'code75-api',
    },
  })
  if (!userRes.ok) throw new HttpError(502, 'Could not read GitHub profile')
  const gh = await userRes.json()

  const now = Date.now()
  const token = randomToken(32)
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO users (id, login, avatar, created_at) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(id) DO UPDATE SET login = excluded.login, avatar = excluded.avatar`,
    ).bind(gh.id, gh.login, gh.avatar_url || null, now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)')
      .bind(await sha256(token), gh.id, now, now + SESSION_DAYS * 86400e3),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
  ])

  return new Response(null, {
    status: 302,
    headers: { Location: `${back}#code75_token=${token}`, 'Set-Cookie': clear },
  })
}

async function auth(request, env) {
  const m = (request.headers.get('Authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{20,})$/)
  if (!m) throw new HttpError(401, 'Not signed in')
  const row = await env.DB.prepare(
    `SELECT u.id, u.login, u.avatar FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?1 AND s.expires_at > ?2`,
  ).bind(await sha256(m[1]), Date.now()).first()
  if (!row) throw new HttpError(401, 'Not signed in')
  return row
}

async function logout(request, env) {
  const m = (request.headers.get('Authorization') || '').match(/^Bearer (.+)$/)
  if (m) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(await sha256(m[1])).run()
  return json({ ok: true })
}

// ---------- progress ----------

async function body(request) {
  const text = await request.text()
  if (text.length > 6 * 1024 * 1024) throw new HttpError(413, 'Too large')
  try {
    return JSON.parse(text || '{}')
  } catch {
    throw new HttpError(400, 'Bad JSON')
  }
}

function validCode(entry) {
  return entry && typeof entry.code === 'string' && entry.code.length <= MAX_CODE &&
    Number.isFinite(entry.at) && entry.at > 0
}

// Merge rules: solved is a union (earliest time kept); for code the newer write wins.
async function sync(request, env) {
  const user = await auth(request, env)
  const input = await body(request)
  const now = Date.now()
  const stmts = []

  for (const [slug, at] of Object.entries(input.solved || {})) {
    if (!SLUG.test(slug)) continue
    const when = Number.isFinite(at) && at > 0 && at <= now ? at : now
    stmts.push(env.DB.prepare(
      `INSERT INTO progress (user_id, slug, solved_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(user_id, slug) DO UPDATE SET
         solved_at = CASE WHEN progress.solved_at IS NULL OR progress.solved_at > excluded.solved_at
                          THEN excluded.solved_at ELSE progress.solved_at END`,
    ).bind(user.id, slug, when))
  }
  for (const [slug, entry] of Object.entries(input.code || {})) {
    if (!SLUG.test(slug) || !validCode(entry)) continue
    stmts.push(upsertCode(env, user.id, slug, entry.code, Math.min(entry.at, now)))
  }
  if (stmts.length > 200) throw new HttpError(400, 'Too many entries')
  if (stmts.length) await env.DB.batch(stmts)

  const { results } = await env.DB.prepare(
    'SELECT slug, solved_at, code, code_updated_at FROM progress WHERE user_id = ?1',
  ).bind(user.id).all()
  const solved = {}
  const code = {}
  for (const r of results) {
    if (r.solved_at) solved[r.slug] = r.solved_at
    if (r.code !== null && r.code_updated_at) code[r.slug] = { code: r.code, at: r.code_updated_at }
  }
  return json({ login: user.login, avatar: user.avatar, solved, code })
}

function upsertCode(env, userId, slug, code, at) {
  return env.DB.prepare(
    `INSERT INTO progress (user_id, slug, code, code_updated_at) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(user_id, slug) DO UPDATE SET code = excluded.code, code_updated_at = excluded.code_updated_at
     WHERE progress.code_updated_at IS NULL OR progress.code_updated_at < excluded.code_updated_at`,
  ).bind(userId, slug, code, at)
}

async function putProgress(request, env, slug) {
  if (!SLUG.test(slug)) throw new HttpError(400, 'Bad slug')
  const user = await auth(request, env)
  const input = await body(request)
  const now = Date.now()
  const stmts = []
  if ('code' in input) {
    if (!validCode(input)) throw new HttpError(400, 'Bad code')
    stmts.push(upsertCode(env, user.id, slug, input.code, Math.min(input.at, now)))
  }
  if (input.solved === true) {
    stmts.push(env.DB.prepare(
      `INSERT INTO progress (user_id, slug, solved_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(user_id, slug) DO UPDATE SET solved_at = COALESCE(progress.solved_at, excluded.solved_at)`,
    ).bind(user.id, slug, now))
  }
  if (stmts.length) await env.DB.batch(stmts)
  return json({ ok: true })
}

// ---------- utils ----------

function randomToken(bytes) {
  const buf = crypto.getRandomValues(new Uint8Array(bytes))
  return btoa(String.fromCharCode(...buf)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
