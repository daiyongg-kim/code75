// Main-thread side of the Pyodide worker: one shared worker, a timeout that
// terminates it (and lazily starts a fresh one), and a "loading" signal.

export interface CaseResult {
  index: number
  ok: boolean
  actual: unknown
  stdout: string
  error: string | null
  ms: number
}

export type RunPayload = { results: CaseResult[] } | { error: string }
export type FillPayload = { cases: unknown[] } | { error: string }

type Pending = { resolve: (v: any) => void; timer?: ReturnType<typeof setTimeout>; limitMs: number }

let worker: Worker | null = null
let ready = false
let nextId = 1
const pending = new Map<number, Pending>()
const readyListeners = new Set<(ready: boolean) => void>()

function setReady(value: boolean) {
  ready = value
  readyListeners.forEach((fn) => fn(value))
}

export function onReadyChange(fn: (ready: boolean) => void) {
  readyListeners.add(fn)
  fn(ready)
  return () => readyListeners.delete(fn)
}

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e) => {
    const { id, type, payload } = e.data
    const job = pending.get(id)
    if (type === 'started') {
      setReady(true)
      if (job) job.timer = setTimeout(() => kill(id), job.limitMs)
    } else if (type === 'done' && job) {
      clearTimeout(job.timer)
      pending.delete(id)
      job.resolve(payload)
    }
  }
  return worker
}

function kill(id: number) {
  worker?.terminate()
  worker = null
  setReady(false)
  for (const [jobId, job] of pending) {
    clearTimeout(job.timer)
    job.resolve(jobId === id ? { timeout: true } : { error: 'Runner restarted' })
  }
  pending.clear()
}

/** Start downloading Python early (e.g. when the editor gets focus). */
export function warmUp() {
  const w = getWorker()
  if (!ready) post(w, { op: 'run', code: '', spec: { cases: [] }, mode: 'run' }, 30000)
}

function post(w: Worker, msg: object, limitMs: number): Promise<any> {
  const id = nextId++
  return new Promise((resolve) => {
    pending.set(id, { resolve, limitMs })
    w.postMessage({ id, ...msg })
  })
}

export function runCode(code: string, spec: object, mode: 'run' | 'submit' | 'all', limitMs = 6000): Promise<RunPayload | { timeout: true }> {
  return post(getWorker(), { op: 'run', code, spec, mode }, limitMs)
}

export function fillExpected(code: string, spec: object, force: boolean): Promise<FillPayload | { timeout: true }> {
  return post(getWorker(), { op: 'fill', code, spec, force }, 20000)
}
