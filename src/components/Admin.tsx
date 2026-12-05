// Owner-only problem editor. Reads and commits problem files through the GitHub
// API with a fine-grained token kept in this browser; there is no server.
import { useEffect, useMemo, useState } from 'react'
import { marked } from 'marked'
import CodeEditor from './CodeEditor'
import { CATALOG } from '../lib/catalog'
import { fillExpected, runCode } from '../runner/client'

const REPO = 'daiyongg-kim/leetcode-daily'
const BRANCH = 'main'
const TOKEN_KEY = 'code75:gh-token'
const FILES = ['description.md', 'meta.json', 'starter.py', 'reference.py', 'tests.json'] as const
type FileName = (typeof FILES)[number]
type Files = Record<FileName, string>

const TEMPLATE: Files = {
  'description.md': 'Describe the task in your own words.\n\n**Constraints**\n- ...\n',
  'meta.json': JSON.stringify({ fn: 'methodName', kind: 'return', params: ['nums'], hints: [] }, null, 2) + '\n',
  'starter.py': 'from typing import List\n\nclass Solution:\n    def methodName(self, nums: List[int]) -> int:\n        pass\n',
  'reference.py': 'from typing import List\n\nclass Solution:\n    def methodName(self, nums: List[int]) -> int:\n        return 0\n',
  'tests.json': JSON.stringify({ cases: [{ args: [[1, 2, 3]], public: true }] }, null, 1) + '\n',
}

const SPEC_KEYS = ['fn', 'kind', 'arg', 'argTypes', 'returnType', 'compare'] as const

async function gh(token: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.headers ?? {}),
    },
  })
  return res
}

async function readFile(token: string, slug: string, name: FileName): Promise<string | null> {
  const res = await gh(token, `/repos/${REPO}/contents/src/problems/${slug}/${name}?ref=${BRANCH}`, {
    headers: { Accept: 'application/vnd.github.raw+json' },
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`${name}: GitHub ${res.status}`)
  return res.text()
}

async function commitFiles(token: string, changes: { path: string; content: string }[], message: string) {
  const json = async (res: Response) => {
    if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`)
    return res.json()
  }
  const ref = await json(await gh(token, `/repos/${REPO}/git/ref/heads/${BRANCH}`))
  const parent = await json(await gh(token, `/repos/${REPO}/git/commits/${ref.object.sha}`))
  const tree = await json(await gh(token, `/repos/${REPO}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({
      base_tree: parent.tree.sha,
      tree: changes.map((c) => ({ path: c.path, mode: '100644', type: 'blob', content: c.content })),
    }),
  }))
  const commit = await json(await gh(token, `/repos/${REPO}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }),
  }))
  await json(await gh(token, `/repos/${REPO}/git/refs/heads/${BRANCH}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha }),
  }))
  return commit.sha as string
}

function buildSpec(files: Files) {
  const meta = JSON.parse(files['meta.json'])
  const tests = JSON.parse(files['tests.json'])
  const spec: Record<string, unknown> = { cases: tests.cases }
  for (const k of SPEC_KEYS) if (k in meta) spec[k] = meta[k]
  return { meta, tests, spec }
}

export default function Admin() {
  const [token, setToken] = useState('')
  const [user, setUser] = useState<string | null>(null)
  const [slug, setSlug] = useState(CATALOG[0].slug)
  const [files, setFiles] = useState<Files | null>(null)
  const [loaded, setLoaded] = useState<Files | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [tab, setTab] = useState<FileName>('description.md')
  const [log, setLog] = useState<{ tone: 'ok' | 'bad' | 'info'; text: string }[]>([])
  const [busy, setBusy] = useState(false)

  const say = (tone: 'ok' | 'bad' | 'info', text: string) => setLog((l) => [{ tone, text }, ...l].slice(0, 30))

  useEffect(() => {
    try {
      const t = localStorage.getItem(TOKEN_KEY)
      if (t) connect(t)
    } catch {}
  }, [])

  async function connect(t: string) {
    const res = await gh(t, `/repos/${REPO}`)
    if (!res.ok) return say('bad', `Token rejected (${res.status}).`)
    const repo = await res.json()
    if (!repo.permissions?.push) return say('bad', 'This token cannot write to the repository.')
    const me = await gh(t, '/user')
    setUser(me.ok ? (await me.json()).login : 'token')
    setToken(t)
    try { localStorage.setItem(TOKEN_KEY, t) } catch {}
  }

  function disconnect() {
    try { localStorage.removeItem(TOKEN_KEY) } catch {}
    setToken('')
    setUser(null)
    setFiles(null)
  }

  async function load(s = slug) {
    setBusy(true)
    try {
      const entries = await Promise.all(FILES.map(async (f) => [f, await readFile(token, s, f)] as const))
      const missing = entries.every(([, v]) => v === null)
      const next = Object.fromEntries(entries.map(([f, v]) => [f, v ?? TEMPLATE[f]])) as Files
      setFiles(next)
      setLoaded(missing ? null : next)
      setIsNew(missing)
      say('info', missing ? `${s}: new problem, starting from a template.` : `${s}: loaded.`)
    } catch (e) {
      say('bad', String(e))
    } finally {
      setBusy(false)
    }
  }

  const dirty = useMemo(
    () => (files ? FILES.filter((f) => !loaded || files[f] !== loaded[f]) : []),
    [files, loaded],
  )

  const update = (name: FileName, value: string) => setFiles((f) => (f ? { ...f, [name]: value } : f))

  function parsed() {
    try {
      return buildSpec(files!)
    } catch (e) {
      say('bad', `JSON error: ${(e as Error).message}`)
      return null
    }
  }

  async function fill(force: boolean) {
    const p = parsed()
    if (!p) return
    setBusy(true)
    const out = await fillExpected(files!['reference.py'], p.spec, force)
    setBusy(false)
    if ('timeout' in out) return say('bad', 'Reference timed out.')
    if ('error' in out) return say('bad', `Reference failed:\n${out.error}`)
    update('tests.json', JSON.stringify({ ...p.tests, cases: out.cases }, null, 1) + '\n')
    say('ok', force ? 'Recomputed every expected value.' : 'Filled missing expected values.')
  }

  async function check(): Promise<boolean> {
    const p = parsed()
    if (!p) return false
    const cases = p.spec.cases as { expected?: unknown; public?: boolean }[]
    if (!cases.some((c) => c.public)) return say('bad', 'Add at least one case with "public": true.'), false
    if (cases.some((c) => !('expected' in c))) return say('bad', 'Some cases have no "expected" — use Fill.'), false
    setBusy(true)
    const ref = await runCode(files!['reference.py'], p.spec, 'all', 20000)
    const starter = await runCode(files!['starter.py'], p.spec, 'all', 20000)
    setBusy(false)
    if ('timeout' in ref || 'error' in ref) return say('bad', `Reference: ${'error' in ref ? ref.error : 'timeout'}`), false
    const bad = ref.results.filter((r) => !r.ok).map((r) => r.index + 1)
    if (bad.length) return say('bad', `Reference fails tests ${bad.join(', ')}.`), false
    if ('error' in starter) return say('bad', `Starter does not compile:\n${starter.error}`), false
    if (!('timeout' in starter) && starter.results.every((r) => r.ok)) say('info', 'Note: the starter already passes every test.')
    say('ok', `Check passed: reference passes all ${ref.results.length} tests.`)
    return true
  }

  async function save() {
    if (!files || !dirty.length) return
    if (!(await check()) && !confirm('Check did not pass. Save anyway?')) return
    const msg = prompt('Commit message', `admin: edit ${slug} (${dirty.join(', ')})`)
    if (!msg) return
    setBusy(true)
    try {
      const sha = await commitFiles(token, dirty.map((f) => ({ path: `src/problems/${slug}/${f}`, content: files[f] })), msg)
      setLoaded(files)
      setIsNew(false)
      say('ok', `Saved as ${sha.slice(0, 7)}. The site rebuilds in about 1–2 minutes.`)
    } catch (e) {
      say('bad', String(e))
    } finally {
      setBusy(false)
    }
  }

  if (!user) return <TokenForm onSubmit={connect} log={log} />

  return (
    <div className="admin">
      <div className="admin-top">
        <select value={slug} onChange={(e) => setSlug(e.target.value)} disabled={busy}>
          {CATALOG.map((p) => <option key={p.slug} value={p.slug}>{p.order}. {p.title}</option>)}
        </select>
        <button className="btn" onClick={() => load()} disabled={busy}>Load</button>
        {files && <a className="btn ghost" href={`/p/${slug}/`} target="_blank">View live ↗</a>}
        <span className="ws-spacer" />
        <span className="who">Signed in as <b>{user}</b></span>
        <button className="btn ghost" onClick={disconnect}>Sign out</button>
      </div>

      {files && (
        <>
          <div className="admin-tabs">
            {FILES.map((f) => (
              <button key={f} className={`tab ${tab === f ? 'on' : ''}`} onClick={() => setTab(f)}>
                {f}{dirty.includes(f) && !isNew ? ' •' : ''}
              </button>
            ))}
          </div>
          <div className="admin-body">
            {tab === 'description.md' ? (
              <div className="split">
                <textarea value={files[tab]} onChange={(e) => update(tab, e.target.value)} spellCheck />
                <div className="preview" dangerouslySetInnerHTML={{ __html: marked.parse(files[tab]) as string }} />
              </div>
            ) : (
              <CodeEditor key={`${slug}:${tab}`} value={files[tab]} onChange={(v) => update(tab, v)}
                language={tab.endsWith('.py') ? 'python' : 'text'} minHeight="460px" />
            )}
          </div>
          <div className="admin-actions">
            <button className="btn" onClick={() => fill(false)} disabled={busy}>Fill missing expected</button>
            <button className="btn" onClick={() => fill(true)} disabled={busy}>Recompute all expected</button>
            <button className="btn" onClick={check} disabled={busy}>Check</button>
            <span className="ws-spacer" />
            <span className="who">{dirty.length ? `${dirty.length} file(s) changed` : 'No changes'}</span>
            <button className="btn primary" onClick={save} disabled={busy || !dirty.length}>Save to GitHub</button>
          </div>
          <p className="admin-note">
            <code>reference.py</code> is your private answer key: it computes expected values and is never shown on the site.
            Spec fields in <code>meta.json</code>: <code>fn</code>, <code>kind</code> (return · inplace · inplace_prefix · design), <code>arg</code>, <code>params</code>, <code>hints</code>, <code>compare</code> (exact · unordered · unordered_inner · float), <code>argTypes</code>/<code>returnType</code> (ListNode · TreeNode).
          </p>
        </>
      )}
      <Log log={log} />
    </div>
  )
}

function TokenForm({ onSubmit, log }: { onSubmit: (t: string) => void; log: { tone: string; text: string }[] }) {
  const [value, setValue] = useState('')
  return (
    <div className="admin narrow">
      <h1>Admin</h1>
      <p>Paste a GitHub <b>fine-grained personal access token</b> with access to only <code>{REPO}</code> and <b>Contents: Read and write</b>. It stays in this browser.</p>
      <p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a token on GitHub ↗</a></p>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(value.trim()) }}>
        <input type="password" value={value} onChange={(e) => setValue(e.target.value)} placeholder="github_pat_…" autoComplete="off" />
        <button className="btn primary" type="submit" disabled={!value.trim()}>Connect</button>
      </form>
      <Log log={log} />
    </div>
  )
}

function Log({ log }: { log: { tone: string; text: string }[] }) {
  if (!log.length) return null
  return (
    <ul className="admin-log">
      {log.map((l, i) => <li key={i} className={l.tone}><pre>{l.text}</pre></li>)}
    </ul>
  )
}
