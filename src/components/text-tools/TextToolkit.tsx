import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 1400)
      }}
      className={SECONDARY_BTN}
    >
      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

/* ----------------------------------------------------------- Text Cleaner -- */

export function TextCleanerTool() {
  const [text, setText] = useState('apple\nbanana\napple\n  cherry  \n\ndate\nbanana')

  const apply = (fn: (lines: string[]) => string[]) => {
    setText((prev) => fn(prev.split('\n')).join('\n'))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => apply((l) => Array.from(new Set(l)))} className={SECONDARY_BTN}>Remove duplicate lines</button>
        <button type="button" onClick={() => apply((l) => l.filter((x) => x.trim() !== ''))} className={SECONDARY_BTN}>Remove empty lines</button>
        <button type="button" onClick={() => apply((l) => l.map((x) => x.trim().replace(/\s+/g, ' ')))} className={SECONDARY_BTN}>Trim & collapse spaces</button>
        <button type="button" onClick={() => apply((l) => [...l].sort((a, b) => a.localeCompare(b)))} className={SECONDARY_BTN}>Sort A–Z</button>
        <button type="button" onClick={() => apply((l) => [...l].sort((a, b) => b.localeCompare(a)))} className={SECONDARY_BTN}>Sort Z–A</button>
        <button type="button" onClick={() => apply((l) => l.map((x, i) => `${i + 1}. ${x}`))} className={SECONDARY_BTN}>Number lines</button>
        <div className="ml-auto"><CopyBtn value={text} /></div>
      </div>
      <textarea
        aria-label="Text cleaner input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal"
      />
    </div>
  )
}

/* ------------------------------------------------- Case & Slug Converter --- */

function wordsOf(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

export function CaseConverterTool() {
  const [input, setInput] = useState('Local First Browser Toolkit 2026')

  const variants = useMemo(() => {
    const w = wordsOf(input)
    const lower = w.map((s) => s.toLowerCase())
    return [
      { label: 'URL Slug / kebab-case', value: lower.join('-') },
      { label: 'snake_case', value: lower.join('_') },
      { label: 'camelCase', value: lower.map((s, i) => (i === 0 ? s : s[0].toUpperCase() + s.slice(1))).join('') },
      { label: 'PascalCase', value: lower.map((s) => s[0].toUpperCase() + s.slice(1)).join('') },
      { label: 'CONSTANT_CASE', value: lower.join('_').toUpperCase() },
      { label: 'Title Case', value: lower.map((s) => s[0].toUpperCase() + s.slice(1)).join(' ') },
      { label: 'UPPERCASE', value: input.toUpperCase() },
      { label: 'lowercase', value: input.toLowerCase() },
    ]
  }, [input])

  return (
    <div className="space-y-4">
      <textarea
        aria-label="Text to convert"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={3}
        className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal"
      />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {variants.map((v) => (
          <div key={v.label} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">{v.label}</p>
              <p className="truncate font-mono text-xs text-neutral-100">{v.value || '—'}</p>
            </div>
            <CopyBtn value={v.value} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ----------------------------------------------------- Lorem & Dummy Text -- */

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip',
  'commodo', 'consequat', 'duis', 'aute', 'irure', 'reprehenderit', 'voluptate', 'velit', 'esse',
]

function makeSentence(seed: number, len = 12): string {
  const words = Array.from({ length: len }, (_, i) => LOREM_WORDS[(seed + i * 7) % LOREM_WORDS.length])
  words[0] = words[0][0].toUpperCase() + words[0].slice(1)
  return `${words.join(' ')}.`
}

export function LoremGeneratorTool() {
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs')
  const [count, setCount] = useState(3)

  const output = useMemo(() => {
    const n = Math.max(1, Math.min(50, count))
    if (unit === 'words') {
      return Array.from({ length: n }, (_, i) => LOREM_WORDS[i % LOREM_WORDS.length]).join(' ')
    }
    if (unit === 'sentences') {
      return Array.from({ length: n }, (_, i) => makeSentence(i * 3, 10 + (i % 6))).join(' ')
    }
    return Array.from({ length: n }, (_, p) =>
      Array.from({ length: 4 }, (_, s) => makeSentence(p * 11 + s * 5, 11 + ((p + s) % 5))).join(' '),
    ).join('\n\n')
  }, [unit, count])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Unit" value={unit} onChange={(e) => setUnit(e.target.value as 'paragraphs' | 'sentences' | 'words')} className={CONTROL}>
          <option value="paragraphs">Paragraphs</option>
          <option value="sentences">Sentences</option>
          <option value="words">Words</option>
        </select>
        <label className="flex items-center gap-1.5 text-xs text-neutral-400">
          <span>Count</span>
          <input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} className={`${CONTROL} w-20`} />
        </label>
        <div className="ml-auto"><CopyBtn value={output} /></div>
      </div>
      <textarea
        aria-label="Generated placeholder text"
        value={output}
        readOnly
        rows={9}
        className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs leading-relaxed text-neutral-200 focus-visible:outline-none"
      />
    </div>
  )
}

/* --------------------------------------------------------- Find & Replace -- */

export function FindReplaceTool() {
  const [text, setText] = useState('Hello world. Welcome to builtwhilebroke. Hello again!')
  const [find, setFind] = useState('Hello')
  const [replace, setReplace] = useState('Hi')
  const [useRegex, setUseRegex] = useState(false)
  const [caseSensitive, setCaseSensitive] = useState(false)

  const { preview, matches, error } = useMemo(() => {
    if (!find) return { preview: text, matches: 0, error: '' }
    try {
      const flags = caseSensitive ? 'g' : 'gi'
      const pattern = useRegex ? new RegExp(find, flags) : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags)
      const hits = text.match(pattern)?.length ?? 0
      return { preview: text.replace(pattern, replace), matches: hits, error: '' }
    } catch (e) {
      return { preview: text, matches: 0, error: e instanceof Error ? e.message : 'Invalid pattern' }
    }
  }, [text, find, replace, useRegex, caseSensitive])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="text" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find..." aria-label="Find" className={`${CONTROL} w-44`} />
        <input type="text" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Replace with..." aria-label="Replace" className={`${CONTROL} w-44`} />
        <label className="flex items-center gap-1.5 text-xs text-neutral-300">
          <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="accent-brand-accent" />
          <span>Regex</span>
        </label>
        <label className="flex items-center gap-1.5 text-xs text-neutral-300">
          <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="accent-brand-accent" />
          <span>Match case</span>
        </label>
        <span className="text-xs text-neutral-400">{matches} match{matches === 1 ? '' : 'es'}</span>
        <button type="button" onClick={() => setText(preview)} disabled={!matches} className={`${PRIMARY_BTN} ml-auto`}>Apply to text</button>
      </div>
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <textarea aria-label="Source text" value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal" />
        <div className="space-y-2">
          <textarea aria-label="Replaced preview" value={preview} readOnly rows={8} className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-300 focus-visible:outline-none" />
          <div className="flex justify-end"><CopyBtn value={preview} /></div>
        </div>
      </div>
    </div>
  )
}
