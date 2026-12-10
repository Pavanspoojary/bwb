import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, RefreshCw } from 'lucide-react'
import { FileDropzone } from '../FileDropzone'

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
        setTimeout(() => setCopied(false), 1500)
      }}
      className={SECONDARY_BTN}
    >
      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

/* ------------------------------------------------------ QR & Barcode Scan -- */

interface BarcodeHit {
  rawValue: string
  format: string
}

export function QrScannerTool() {
  const [results, setResults] = useState<BarcodeHit[]>([])
  const [cameraOn, setCameraOn] = useState(false)
  const [error, setError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)

  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window

  const stopCamera = () => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraOn(false)
  }

  useEffect(() => stopCamera, [])

  const scanImage = async (file: File) => {
    setError('')
    setResults([])
    if (!supported) {
      setError('BarcodeDetector API is not available in this browser. Try Chrome, Edge, or Android.')
      return
    }
    try {
      const Detector = (window as unknown as { BarcodeDetector: new () => { detect: (img: ImageBitmap) => Promise<BarcodeHit[]> } }).BarcodeDetector
      const detector = new Detector()
      const bmp = await createImageBitmap(file)
      const hits = await detector.detect(bmp)
      bmp.close()
      if (!hits.length) setError('No QR code or barcode found in this image.')
      else setResults(hits.map((h) => ({ rawValue: h.rawValue, format: h.format })))
    } catch {
      setError('Could not scan this image.')
    }
  }

  const startCamera = async () => {
    setError('')
    setResults([])
    if (!supported) {
      setError('BarcodeDetector API is not available in this browser. Try Chrome or Edge.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      setCameraOn(true)
      if (videoRef.current) videoRef.current.srcObject = stream
      const Detector = (window as unknown as { BarcodeDetector: new () => { detect: (v: HTMLVideoElement) => Promise<BarcodeHit[]> } }).BarcodeDetector
      const detector = new Detector()
      timerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return
        try {
          const hits = await detector.detect(videoRef.current)
          if (hits.length) {
            setResults(hits.map((h) => ({ rawValue: h.rawValue, format: h.format })))
            stopCamera()
          }
        } catch {
          // ignore transient frame errors
        }
      }, 350)
    } catch {
      setError('Camera permission denied or unavailable.')
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/*"
        compact={results.length > 0}
        label="Upload QR / barcode image"
        hint="or drag and drop a screenshot or photo containing a QR code"
        onFiles={(files) => { const f = files[0]; if (f) void scanImage(f) }}
      />
      <div className="flex flex-wrap items-center gap-3">
        {!cameraOn ? (
          <button type="button" onClick={() => void startCamera()} className={PRIMARY_BTN}>Scan with camera</button>
        ) : (
          <button type="button" onClick={stopCamera} className={SECONDARY_BTN}>Stop camera</button>
        )}
      </div>
      {cameraOn && (
        <video ref={videoRef} autoPlay playsInline muted className="max-h-72 w-full rounded-xl border border-neutral-800 bg-black object-cover" />
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {results.length > 0 && (
        <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          {results.map((hit, idx) => (
            <div key={idx} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-neutral-500">{hit.format}</p>
                <p className="break-all font-mono text-xs text-neutral-100">{hit.rawValue}</p>
              </div>
              <CopyBtn value={hit.rawValue} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------- JSON to TS / Zod --- */

function toPascal(s: string): string {
  return s.replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase()).replace(/^[a-z]/, (c) => c.toUpperCase()) || 'Item'
}

function inferTs(val: unknown, name: string, out: string[]): string {
  if (val === null) return 'null'
  if (Array.isArray(val)) {
    if (!val.length) return 'unknown[]'
    return `${inferTs(val[0], `${name}Item`, out)}[]`
  }
  if (typeof val === 'object') {
    const typeName = toPascal(name)
    const lines = Object.entries(val as Record<string, unknown>).map(([k, v]) => {
      const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k)
      return `  ${safeKey}: ${inferTs(v, k, out)}`
    })
    out.push(`export interface ${typeName} {\n${lines.join('\n')}\n}`)
    return typeName
  }
  return typeof val
}

function inferZod(val: unknown): string {
  if (val === null) return 'z.null()'
  if (Array.isArray(val)) return `z.array(${val.length ? inferZod(val[0]) : 'z.unknown()'})`
  if (typeof val === 'object') {
    const lines = Object.entries(val as Record<string, unknown>).map(([k, v]) => `  ${JSON.stringify(k)}: ${inferZod(v)},`)
    return `z.object({\n${lines.join('\n')}\n})`
  }
  if (typeof val === 'string') return 'z.string()'
  if (typeof val === 'number') return 'z.number()'
  if (typeof val === 'boolean') return 'z.boolean()'
  return 'z.unknown()'
}

function inferSql(val: unknown, table = 'items'): string {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return '-- Provide a JSON object or array of objects'
  const cols = Object.entries(val as Record<string, unknown>).map(([k, v]) => {
    const type = typeof v === 'number' ? (Number.isInteger(v) ? 'INTEGER' : 'DOUBLE PRECISION') : typeof v === 'boolean' ? 'BOOLEAN' : 'TEXT'
    return `  ${k.replace(/[^a-zA-Z0-9_]/g, '_')} ${type}`
  })
  return `CREATE TABLE ${table} (\n${cols.join(',\n')}\n);`
}

export function JsonToTypesTool() {
  const [input, setInput] = useState('{\n  "id": 1,\n  "name": "builtwhilebroke",\n  "localOnly": true,\n  "tags": ["pdf", "media"]\n}')
  const [target, setTarget] = useState<'ts' | 'zod' | 'sql'>('ts')
  const [rootName, setRootName] = useState('Root')

  const { output, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(input) as unknown
      if (target === 'ts') {
        const defs: string[] = []
        const root = inferTs(parsed, rootName || 'Root', defs)
        if (!defs.length) defs.push(`export type ${toPascal(rootName || 'Root')} = ${root}`)
        return { output: defs.join('\n\n'), error: '' }
      }
      if (target === 'zod') {
        return { output: `import { z } from 'zod'\n\nexport const ${toPascal(rootName || 'Root')}Schema = ${inferZod(parsed)}`, error: '' }
      }
      const sample = Array.isArray(parsed) ? parsed[0] : parsed
      return { output: inferSql(sample, (rootName || 'items').toLowerCase()), error: '' }
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Invalid JSON' }
    }
  }, [input, target, rootName])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Target language" value={target} onChange={(e) => setTarget(e.target.value as 'ts' | 'zod' | 'sql')} className={CONTROL}>
          <option value="ts">TypeScript Interfaces</option>
          <option value="zod">Zod Schema</option>
          <option value="sql">SQL CREATE TABLE</option>
        </select>
        <input
          type="text"
          aria-label="Root name"
          value={rootName}
          onChange={(e) => setRootName(e.target.value)}
          placeholder="Root name"
          className={`${CONTROL} w-36`}
        />
        {output && <div className="ml-auto"><CopyBtn value={output} /></div>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          aria-label="Sample JSON input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={11}
          className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal"
        />
        <textarea
          aria-label="Generated code output"
          value={error || output}
          readOnly
          rows={11}
          className={`w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs focus-visible:outline-none ${error ? 'text-rose-400' : 'text-neutral-200'}`}
        />
      </div>
    </div>
  )
}

/* ----------------------------------------------------- Timestamp & Cron --- */

function explainCron(expr: string): string {
  const parts = expr.trim().split(/\s+/)
  if (parts.length !== 5) return 'Enter a standard 5-field cron expression: minute hour day-of-month month day-of-week'
  const [min, hr, dom, mon, dow] = parts
  return `Minute: ${min} · Hour: ${hr} · Day of month: ${dom} · Month: ${mon} · Day of week: ${dow}`
}

export function TimestampCronTool() {
  const [epochInput, setEpochInput] = useState(() => String(Math.floor(Date.now() / 1000)))
  const [isoInput, setIsoInput] = useState(() => new Date().toISOString())
  const [cron, setCron] = useState('0 9 * * 1-5')

  const parsedEpoch = useMemo(() => {
    const n = Number(epochInput.trim())
    if (!Number.isFinite(n)) return null
    const ms = Math.abs(n) < 1e12 ? n * 1000 : n
    const d = new Date(ms)
    return Number.isNaN(d.getTime()) ? null : d
  }, [epochInput])

  const parsedIso = useMemo(() => {
    const d = new Date(isoInput.trim())
    return Number.isNaN(d.getTime()) ? null : d
  }, [isoInput])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-200">Unix Timestamp → Date</span>
            <button type="button" onClick={() => setEpochInput(String(Math.floor(Date.now() / 1000)))} className="text-xs text-brand-signal underline">Now</button>
          </div>
          <input type="text" value={epochInput} onChange={(e) => setEpochInput(e.target.value)} className={`${CONTROL} w-full font-mono`} aria-label="Unix timestamp" />
          {parsedEpoch ? (
            <div className="space-y-1 pt-1 text-xs text-neutral-400">
              <p>UTC: <span className="font-mono text-neutral-200">{parsedEpoch.toUTCString()}</span></p>
              <p>ISO: <span className="font-mono text-neutral-200">{parsedEpoch.toISOString()}</span></p>
              <p>Local: <span className="font-mono text-neutral-200">{parsedEpoch.toLocaleString()}</span></p>
            </div>
          ) : (
            <p className="text-xs text-rose-400">Invalid timestamp</p>
          )}
        </div>

        <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="block text-xs font-medium text-neutral-200">ISO / Date String → Unix Timestamp</span>
          <input type="text" value={isoInput} onChange={(e) => setIsoInput(e.target.value)} className={`${CONTROL} w-full font-mono`} aria-label="ISO date string" />
          {parsedIso ? (
            <div className="space-y-1 pt-1 text-xs text-neutral-400">
              <p>Seconds: <span className="font-mono text-neutral-200">{Math.floor(parsedIso.getTime() / 1000)}</span></p>
              <p>Milliseconds: <span className="font-mono text-neutral-200">{parsedIso.getTime()}</span></p>
            </div>
          ) : (
            <p className="text-xs text-rose-400">Invalid date string</p>
          )}
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-neutral-200">Cron Expression Breakdown</span>
          <div className="flex gap-1.5">
            {['*/5 * * * *', '0 * * * *', '0 9 * * 1-5', '0 0 1 * *'].map((preset) => (
              <button key={preset} type="button" onClick={() => setCron(preset)} className="rounded border border-neutral-800 px-2 py-0.5 font-mono text-[10px] text-neutral-400 hover:text-white">{preset}</button>
            ))}
          </div>
        </div>
        <input type="text" value={cron} onChange={(e) => setCron(e.target.value)} className={`${CONTROL} w-full font-mono`} aria-label="Cron expression" />
        <p className="text-xs text-neutral-300">{explainCron(cron)}</p>
      </div>
    </div>
  )
}

/* ----------------------------------------------------- Markdown Editor --- */

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function renderMarkdown(md: string): string {
  const lines = md.split('\n')
  const html: string[] = []
  let inCode = false
  for (const raw of lines) {
    if (raw.startsWith('```')) {
      html.push(inCode ? '</code></pre>' : '<pre class="rounded-lg bg-neutral-900 p-3 font-mono text-xs overflow-x-auto"><code>')
      inCode = !inCode
      continue
    }
    if (inCode) {
      html.push(`${escapeHtml(raw)}\n`)
      continue
    }
    let line = escapeHtml(raw)
    line = line
      .replace(/`([^`]+)`/g, '<code class="rounded bg-neutral-900 px-1 py-0.5 font-mono text-xs">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    if (line.startsWith('### ')) html.push(`<h3 class="mt-3 text-sm font-semibold text-neutral-100">${line.slice(4)}</h3>`)
    else if (line.startsWith('## ')) html.push(`<h2 class="mt-4 text-base font-semibold text-neutral-100">${line.slice(3)}</h2>`)
    else if (line.startsWith('# ')) html.push(`<h1 class="mt-2 text-xl font-semibold text-neutral-100">${line.slice(2)}</h1>`)
    else if (line.startsWith('- ')) html.push(`<li class="ml-4 list-disc text-xs text-neutral-300">${line.slice(2)}</li>`)
    else if (line.trim() === '') html.push('<div class="h-2"></div>')
    else html.push(`<p class="text-xs leading-relaxed text-neutral-300">${line}</p>`)
  }
  if (inCode) html.push('</code></pre>')
  return html.join('')
}

export function MarkdownEditorTool() {
  const [md, setMd] = useState('# Notes\n\nWrite **Markdown** locally with zero uploads.\n\n- Fast\n- Private\n- Export `.md` or `.html`')
  const html = useMemo(() => renderMarkdown(md), [md])

  const download = (content: string, name: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CopyBtn value={html} />
        <button type="button" onClick={() => download(md, 'document.md', 'text/markdown')} className={SECONDARY_BTN}>
          <Download className="size-3.5" aria-hidden="true" />
          <span>Export .md</span>
        </button>
        <button type="button" onClick={() => download(`<!doctype html><html><body>${html}</body></html>`, 'document.html', 'text/html')} className={PRIMARY_BTN}>
          <Download className="size-3.5" aria-hidden="true" />
          <span>Export .html</span>
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          aria-label="Markdown input"
          value={md}
          onChange={(e) => setMd(e.target.value)}
          rows={12}
          className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal"
        />
        <div
          aria-label="Markdown preview"
          className="min-h-[16rem] rounded-xl border border-neutral-800 bg-neutral-950 p-4"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------ UUID / ULID / NanoID --- */

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const NANO_ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-'

function makeUlid(): string {
  let t = Date.now()
  let timeStr = ''
  for (let i = 0; i < 10; i++) {
    timeStr = CROCKFORD[t % 32] + timeStr
    t = Math.floor(t / 32)
  }
  const rand = crypto.getRandomValues(new Uint8Array(16))
  let randStr = ''
  for (let i = 0; i < 16; i++) randStr += CROCKFORD[rand[i] % 32]
  return timeStr + randStr
}

function makeNano(len = 21): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  let out = ''
  for (let i = 0; i < len; i++) out += NANO_ALPHA[bytes[i] % NANO_ALPHA.length]
  return out
}

export function UuidGeneratorTool() {
  const [kind, setKind] = useState<'uuid' | 'ulid' | 'nanoid'>('uuid')
  const [count, setCount] = useState(10)
  const [ids, setIds] = useState<string[]>(() => Array.from({ length: 10 }, () => crypto.randomUUID()))

  const regenerate = (nextKind = kind, nextCount = count) => {
    const list = Array.from({ length: nextCount }, () =>
      nextKind === 'uuid' ? crypto.randomUUID() : nextKind === 'ulid' ? makeUlid() : makeNano(21),
    )
    setIds(list)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="ID type"
          value={kind}
          onChange={(e) => {
            const k = e.target.value as 'uuid' | 'ulid' | 'nanoid'
            setKind(k)
            regenerate(k, count)
          }}
          className={CONTROL}
        >
          <option value="uuid">UUID v4</option>
          <option value="ulid">ULID (Sortable)</option>
          <option value="nanoid">NanoID (21 chars)</option>
        </select>
        <label className="flex items-center gap-1.5 text-xs text-neutral-400">
          <span>Count</span>
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => {
              const c = Math.max(1, Math.min(100, Number(e.target.value) || 1))
              setCount(c)
              regenerate(kind, c)
            }}
            className={`${CONTROL} w-20`}
          />
        </label>
        <button type="button" onClick={() => regenerate()} className={PRIMARY_BTN}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          <span>Generate</span>
        </button>
        <div className="ml-auto"><CopyBtn value={ids.join('\n')} /></div>
      </div>
      <textarea
        aria-label="Generated IDs"
        value={ids.join('\n')}
        readOnly
        rows={Math.min(12, Math.max(4, count))}
        className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-200 focus-visible:outline-none"
      />
    </div>
  )
}
