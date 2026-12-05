import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorView, keymap } from '@codemirror/view'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import { indentWithTab } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'

interface Props {
  value: string
  onChange: (value: string) => void
  language?: 'python' | 'text'
  onRun?: () => void
  onSubmit?: () => void
  onFocus?: () => void
  minHeight?: string
}

const isDark = () => {
  const t = document.documentElement.dataset.theme
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
}

const baseTheme = (minHeight: string) =>
  EditorView.theme({
    '&': { fontSize: '13.5px', height: '100%' },
    '.cm-scroller': { fontFamily: 'var(--mono)', minHeight, lineHeight: '1.55' },
    '&.cm-focused': { outline: 'none' },
  })

export default function CodeEditor({ value, onChange, language = 'python', onRun, onSubmit, onFocus, minHeight = '320px' }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const handlers = useRef({ onChange, onRun, onSubmit, onFocus })
  handlers.current = { onChange, onRun, onSubmit, onFocus }

  useEffect(() => {
    const theme = new Compartment()
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          Prec.highest(
            keymap.of([
              { key: 'Mod-Enter', run: () => (handlers.current.onRun?.(), true) },
              { key: 'Shift-Mod-Enter', run: () => (handlers.current.onSubmit?.(), true) },
            ]),
          ),
          language === 'python' ? python() : [],
          EditorState.tabSize.of(4),
          baseTheme(minHeight),
          theme.of(isDark() ? oneDark : []),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) handlers.current.onChange(u.state.doc.toString())
            if (u.focusChanged && u.view.hasFocus) handlers.current.onFocus?.()
          }),
        ],
      }),
    })
    view.current = v
    const retheme = () => v.dispatch({ effects: theme.reconfigure(isDark() ? oneDark : []) })
    const mq = matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', retheme)
    window.addEventListener('code75:theme', retheme)
    return () => {
      mq.removeEventListener('change', retheme)
      window.removeEventListener('code75:theme', retheme)
      v.destroy()
    }
  }, [])

  // Replace the document when the value changes from outside (reset, admin load).
  useEffect(() => {
    const v = view.current
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
    }
  }, [value])

  return <div className="code-editor" ref={host} />
}
