import { useEffect, useMemo, useRef, useState } from 'react'
import CodeEditor from './CodeEditor'
import { onReadyChange, runCode, warmUp, type CaseResult } from '../runner/client'
import { clearCode, loadCode, markSolved, saveCode } from '../lib/progress'
import type { TestCase } from '../lib/problems'

interface Props {
  slug: string
  starter: string
  params: string[]
  spec: { cases: TestCase[] } & Record<string, unknown>
  nextHref?: string
}

type Outcome =
  | { kind: 'run'; results: CaseResult[] }
  | { kind: 'submit'; results: CaseResult[]; total: number }
  | { kind: 'error'; message: string }
  | { kind: 'timeout' }

const show = (v: unknown) => JSON.stringify(v)

export default function Workspace({ slug, starter, params, spec, nextHref }: Props) {
  const [code, setCode] = useState(starter)
  const [busy, setBusy] = useState<null | 'run' | 'submit'>(null)
  const [pyReady, setPyReady] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [tab, setTab] = useState(0)
  const saveTimer = useRef<ReturnType<typeof setTimeout>>()

  const edited = useRef(false)

  useEffect(() => {
    const saved = loadCode(slug)
    if (saved !== null) setCode(saved)
    // Code synced from another device replaces the editor only if nothing was typed here yet.
    const onSynced = () => {
      if (!edited.current) setCode(loadCode(slug) ?? starter)
    }
    window.addEventListener('code75:synced', onSynced)
    const off = onReadyChange(setPyReady)
    return () => {
      window.removeEventListener('code75:synced', onSynced)
      off()
    }
  }, [slug])

  const onChange = (value: string) => {
    edited.current = true
    setCode(value)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => saveCode(slug, value), 400)
  }

  const execute = async (mode: 'run' | 'submit') => {
    if (busy) return
    saveCode(slug, code)
    setBusy(mode)
    setTab(0)
    const out = await runCode(code, spec, mode, mode === 'submit' ? 8000 : 5000)
    setBusy(null)
    if ('timeout' in out) return setOutcome({ kind: 'timeout' })
    if ('error' in out) return setOutcome({ kind: 'error', message: out.error })
    if (mode === 'submit') {
      const passed = out.results.every((r) => r.ok) && out.results.length === spec.cases.length
      if (passed) markSolved(slug)
      setOutcome({ kind: 'submit', results: out.results, total: spec.cases.length })
    } else {
      setOutcome({ kind: 'run', results: out.results })
    }
  }

  const reset = () => {
    if (!confirm('Replace your code with the starter code?')) return
    clearCode(slug)
    setCode(starter)
    setOutcome(null)
  }

  const label = busy
    ? pyReady ? 'Running…' : 'Loading Python…'
    : null

  return (
    <div className="ws">
      <div className="ws-bar">
        <span className="ws-lang">Python 3</span>
        <button className="btn ghost" onClick={reset} disabled={!!busy}>Reset</button>
        <span className="ws-spacer" />
        <button className="btn" onClick={() => execute('run')} disabled={!!busy} title="Run the examples (⌘/Ctrl + Enter)">
          {busy === 'run' ? label : 'Run'}
        </button>
        <button className="btn primary" onClick={() => execute('submit')} disabled={!!busy} title="Run every test (⌘/Ctrl + Shift + Enter)">
          {busy === 'submit' ? label : 'Submit'}
        </button>
      </div>
      <div className="ws-editor">
        <CodeEditor
          value={code}
          onChange={onChange}
          onRun={() => execute('run')}
          onSubmit={() => execute('submit')}
          onFocus={warmUp}
        />
      </div>
      <div className="ws-out" aria-live="polite">
        {!outcome && !busy && (
          <p className="ws-hint">
            <b>Run</b> checks the examples · <b>Submit</b> checks every test.
            {!pyReady && ' The first run downloads Python (about 10 MB) and takes a few seconds.'}
          </p>
        )}
        {busy && !outcome && <p className="ws-hint">{label}</p>}
        {outcome && <OutcomeView outcome={outcome} spec={spec} params={params} tab={tab} setTab={setTab} nextHref={nextHref} />}
      </div>
    </div>
  )
}

function OutcomeView({ outcome, spec, params, tab, setTab, nextHref }: {
  outcome: Outcome
  spec: Props['spec']
  params: string[]
  tab: number
  setTab: (i: number) => void
  nextHref?: string
}) {
  if (outcome.kind === 'timeout') {
    return <div className="verdict bad"><h3>Time limit exceeded</h3><p>Your code ran too long. Look for an infinite loop or a slower-than-needed approach.</p></div>
  }
  if (outcome.kind === 'error') {
    return <div className="verdict bad"><h3>Error</h3><pre>{outcome.message}</pre></div>
  }
  const { results } = outcome
  if (outcome.kind === 'submit') {
    const failed = results.find((r) => !r.ok)
    if (!failed) {
      const ms = results.reduce((s, r) => s + r.ms, 0)
      return (
        <div className="verdict ok">
          <h3>Accepted</h3>
          <p>{outcome.total} / {outcome.total} tests passed · {ms.toFixed(1)} ms total</p>
          {nextHref && <a className="btn primary" href={nextHref}>Next problem →</a>}
        </div>
      )
    }
    return (
      <div className="verdict bad">
        <h3>{failed.error ? 'Runtime error' : 'Wrong answer'}</h3>
        <p>{results.length - 1} / {outcome.total} tests passed. Failing test #{failed.index + 1}:</p>
        <CaseDetail result={failed} testCase={spec.cases[failed.index]} params={params} />
      </div>
    )
  }
  const allOk = results.every((r) => r.ok)
  return (
    <div>
      <div className={`verdict-line ${allOk ? 'ok' : 'bad'}`}>{allOk ? 'All examples passed' : 'Some examples failed'}</div>
      <div className="tabs" role="tablist">
        {results.map((r, i) => (
          <button key={i} role="tab" aria-selected={i === tab} className={`tab ${r.ok ? 'ok' : 'bad'}`} onClick={() => setTab(i)}>
            {r.ok ? '✓' : '✗'} Case {i + 1}
          </button>
        ))}
      </div>
      {results[tab] && <CaseDetail result={results[tab]} testCase={spec.cases[results[tab].index]} params={params} />}
    </div>
  )
}

function CaseDetail({ result, testCase, params }: { result: CaseResult; testCase: TestCase; params: string[] }) {
  return (
    <div className="case">
      <div className="kv"><span>Input</span>
        <pre>{testCase.args.map((a, i) => `${params[i] ?? `arg${i + 1}`} = ${show(a)}`).join('\n')}</pre>
      </div>
      {result.error ? (
        <div className="kv"><span>Error</span><pre className="err">{result.error}</pre></div>
      ) : (
        <div className="kv"><span>Your output</span><pre className={result.ok ? '' : 'err'}>{show(result.actual)}</pre></div>
      )}
      <div className="kv"><span>Expected</span><pre>{show(testCase.expected)}</pre></div>
      {result.stdout && <div className="kv"><span>Printed</span><pre>{result.stdout}</pre></div>}
    </div>
  )
}
