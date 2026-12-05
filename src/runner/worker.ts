/// <reference lib="webworker" />
// Runs user code with Pyodide off the main thread. The page kills this worker
// on timeout, so an infinite loop never freezes the tab.
import harness from './harness.py?raw'

export const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'

type Request = { id: number; op: 'run' | 'fill'; code: string; spec: unknown; mode?: string; force?: boolean }

let pyodide: any
let loading: Promise<void> | null = null

function init() {
  loading ??= (async () => {
    const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`)
    pyodide = await loadPyodide({ indexURL: PYODIDE_URL })
    pyodide.runPython(harness)
  })()
  return loading
}

self.onmessage = async (e: MessageEvent<Request>) => {
  const { id, op, code, spec, mode, force } = e.data
  try {
    await init()
    self.postMessage({ id, type: 'started' })
    const fn = pyodide.globals.get(op === 'fill' ? 'fill' : 'run')
    const out = op === 'fill' ? fn(code, JSON.stringify(spec), !!force) : fn(code, JSON.stringify(spec), mode ?? 'run')
    fn.destroy?.()
    self.postMessage({ id, type: 'done', payload: JSON.parse(out) })
  } catch (err) {
    self.postMessage({ id, type: 'done', payload: { error: String(err) } })
  }
}

self.postMessage({ type: 'boot' })
