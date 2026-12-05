// Loads problem folders at build time. reference.py is deliberately never
// imported here, so solutions are not shipped to the site.
import { CATALOG, type CatalogEntry } from './catalog'

export interface TestCase {
  args: unknown[]
  expected?: unknown
  public?: boolean
}

export interface ProblemMeta {
  fn: string
  kind: 'return' | 'inplace' | 'inplace_prefix' | 'design'
  arg?: number
  argTypes?: string[]
  returnType?: string
  compare?: 'exact' | 'unordered' | 'unordered_inner' | 'float'
  params: string[]
  hints?: string[]
}

export interface Problem extends CatalogEntry {
  meta: ProblemMeta
  description: string
  starter: string
  cases: TestCase[]
}

const pick = <T>(files: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(files).map(([path, mod]) => [path.split('/').at(-2)!, mod as T]))

const metas = pick<ProblemMeta>(import.meta.glob('../problems/*/meta.json', { eager: true, import: 'default' }))
const descriptions = pick<string>(import.meta.glob('../problems/*/description.md', { eager: true, query: '?raw', import: 'default' }))
const starters = pick<string>(import.meta.glob('../problems/*/starter.py', { eager: true, query: '?raw', import: 'default' }))
const tests = pick<{ cases: TestCase[] }>(import.meta.glob('../problems/*/tests.json', { eager: true, import: 'default' }))

export const PROBLEMS: Problem[] = CATALOG.filter((p) => metas[p.slug]).map((p) => ({
  ...p,
  meta: metas[p.slug],
  description: descriptions[p.slug] ?? '',
  starter: starters[p.slug] ?? '',
  cases: tests[p.slug]?.cases ?? [],
}))

export const AVAILABLE = new Set(PROBLEMS.map((p) => p.slug))

/** The subset of meta the judge needs, plus the cases. */
export const judgeSpec = (p: Problem) => {
  const { fn, kind, arg, argTypes, returnType, compare } = p.meta
  return { fn, kind, arg, argTypes, returnType, compare, cases: p.cases }
}
