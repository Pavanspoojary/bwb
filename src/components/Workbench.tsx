import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Binary,
  Check,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  Palette,
  Scale,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  convertImageFile,
  formatBytes,
  type ImageConversionResult,
  type ImageTargetFormat,
} from '../lib/converters/images'
import { convertData, type DataFormat } from '../lib/converters/data'
import { transformText, type TextTransform } from '../lib/converters/text'
import { parseAndConvertColor } from '../lib/converters/color'
import { convertUnit, UNIT_GROUPS, type UnitCategory } from '../lib/converters/units'

type WorkbenchTab = 'images' | 'data' | 'text' | 'color' | 'units'

const TABS: { id: WorkbenchTab; label: string; icon: typeof ImageIcon }[] = [
  { id: 'images', label: 'Images', icon: ImageIcon },
  { id: 'data', label: 'Data & Code', icon: FileCode2 },
  { id: 'text', label: 'Text & Hash', icon: Binary },
  { id: 'color', label: 'Color', icon: Palette },
  { id: 'units', label: 'Units & Time', icon: Scale },
]

const DATA_FORMATS: { id: DataFormat; label: string; ext: string }[] = [
  { id: 'json', label: 'JSON', ext: 'json' },
  { id: 'yaml', label: 'YAML', ext: 'yaml' },
  { id: 'csv', label: 'CSV', ext: 'csv' },
  { id: 'tsv', label: 'TSV', ext: 'tsv' },
  { id: 'xml', label: 'XML', ext: 'xml' },
  { id: 'env', label: '.ENV', ext: 'env' },
]

const SAMPLE_JSON = JSON.stringify(
  [
    { id: 1, tool: 'all-type-converter', status: 'live', localOnly: true },
    { id: 2, tool: 'schema-bridge', status: 'live', localOnly: true },
    { id: 3, tool: 'next-bwb-drop', status: 'queued', localOnly: true },
  ],
  null,
  2
)

const TEXT_MODES: { id: TextTransform; label: string }[] = [
  { id: 'base64-encode', label: 'Base64 Encode' },
  { id: 'base64-decode', label: 'Base64 Decode' },
  { id: 'url-encode', label: 'URL Encode' },
  { id: 'url-decode', label: 'URL Decode' },
  { id: 'hex-encode', label: 'Hex Encode' },
  { id: 'hex-decode', label: 'Hex Decode' },
  { id: 'jwt-decode', label: 'JWT Decode' },
  { id: 'markdown-to-html', label: 'Markdown to HTML' },
  { id: 'html-to-text', label: 'HTML to Text' },
  { id: 'sha256', label: 'SHA-256 Hash' },
  { id: 'sha512', label: 'SHA-512 Hash' },
  { id: 'camel-case', label: 'camelCase' },
  { id: 'snake-case', label: 'snake_case' },
  { id: 'kebab-case', label: 'kebab-case' },
]

const CONTROL_BTN =
  'inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-neutral-700 hover:bg-neutral-800 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400'

function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!value) return
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  return (
    <button type="button" onClick={handleCopy} disabled={!value} className={CONTROL_BTN}>
      {copied ? <Check className="w-3.5 h-3.5 text-amber-400" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  )
}

export function Workbench() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('images')

  return (
    <section id="workbench" className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-amber-400 mb-2">
            Workbench
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-100">
            Convert anything locally
          </h2>
        </div>
        <div
          role="tablist"
          aria-label="Converter categories"
          className="flex flex-wrap gap-1.5 rounded-lg border border-neutral-800/80 bg-neutral-900/90 p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'bg-neutral-800 text-neutral-100 border border-neutral-700/70'
                    : 'text-neutral-400 border border-transparent hover:text-neutral-200 hover:bg-neutral-800/40'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-neutral-500'}`} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800/80 bg-neutral-900/90 p-4 sm:p-6">
        {activeTab === 'images' && <ImagesPanel />}
        {activeTab === 'data' && <DataPanel />}
        {activeTab === 'text' && <TextPanel />}
        {activeTab === 'color' && <ColorPanel />}
        {activeTab === 'units' && <UnitsPanel />}
      </div>
    </section>
  )
}

function ImagesPanel() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [targetFormat, setTargetFormat] = useState<ImageTargetFormat>('webp')
  const [quality, setQuality] = useState(85)
  const [maxWidth, setMaxWidth] = useState('')
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<ImageConversionResult[]>([])

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|svg|gif|bmp)$/i.test(f.name))
      if (list.length === 0) {
        setError('Drop PNG, JPEG, WebP, SVG, GIF, or BMP files.')
        return
      }
      setError(null)
      setBusy(true)
      try {
        const parsedWidth = maxWidth.trim() ? Number(maxWidth) : undefined
        const converted = await Promise.all(
          list.map((file) =>
            convertImageFile(file, {
              targetFormat,
              quality: quality / 100,
              maxWidth: parsedWidth && parsedWidth > 0 ? parsedWidth : undefined,
            })
          )
        )
        setResults((prev) => [...converted, ...prev])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Image conversion failed.')
      } finally {
        setBusy(false)
      }
    },
    [maxWidth, quality, targetFormat]
  )

  const clearResults = () => {
    results.forEach((r) => URL.revokeObjectURL(r.url))
    setResults([])
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-neutral-800 bg-neutral-950/70 p-3.5">
        <label className="flex flex-col gap-1.5 text-xs text-neutral-400">
          <span>Output format</span>
          <select
            value={targetFormat}
            onChange={(e) => setTargetFormat(e.target.value as ImageTargetFormat)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-sm text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            <option value="webp">WebP (Smallest)</option>
            <option value="png">PNG (Lossless)</option>
            <option value="jpeg">JPEG (Universal)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-neutral-400">
          <span className="flex items-center justify-between">
            <span>Quality</span>
            <span className="font-mono text-neutral-200">{targetFormat === 'png' ? 'Lossless' : `${quality}%`}</span>
          </span>
          <input
            type="range"
            min={10}
            max={100}
            value={quality}
            disabled={targetFormat === 'png'}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="mt-1.5 accent-amber-500 disabled:opacity-40"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-neutral-400">
          <span>Max width (optional px)</span>
          <input
            type="number"
            min={16}
            max={8000}
            placeholder="Original"
            value={maxWidth}
            onChange={(e) => setMaxWidth(e.target.value)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-sm font-mono text-neutral-100 placeholder:text-neutral-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          />
        </label>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (e.dataTransfer.files.length > 0) {
            void processFiles(e.dataTransfer.files)
          }
        }}
        className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-[border-color,background-color] duration-150 ${
          dragging
            ? 'border-amber-500/70 bg-amber-500/[0.05]'
            : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-700'
        }`}
      >
        <Upload className="w-5 h-5 text-amber-400 mb-3" />
        <p className="text-sm font-medium text-neutral-200">
          {busy ? 'Converting in browser...' : 'Drop images here or choose files'}
        </p>
        <p className="text-xs text-neutral-500 mt-1 mb-4">
          PNG, JPEG, WebP, SVG, GIF, BMP. Nothing leaves your device.
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void processFiles(e.target.files)
              e.target.value = ''
            }
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          Select Images
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-red-900/70 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-neutral-400">
              {results.length} {results.length === 1 ? 'file' : 'files'} converted
            </span>
            <button type="button" onClick={clearResults} className={CONTROL_BTN}>
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
          <div className="divide-y divide-neutral-800/80 rounded-lg border border-neutral-800 bg-neutral-950/70">
            {results.map((item, index) => {
              const deltaPct = Math.round(
                ((item.convertedSize - item.originalSize) / Math.max(1, item.originalSize)) * 100
              )
              return (
                <div
                  key={`${item.outputName}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.url}
                      alt={item.outputName}
                      className="h-9 w-9 rounded border border-neutral-800 object-cover bg-neutral-900 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-100 truncate">
                        {item.outputName}
                      </p>
                      <p className="text-xs font-mono text-neutral-400">
                        {item.width}x{item.height} · {formatBytes(item.originalSize)} to{' '}
                        {formatBytes(item.convertedSize)} ({deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}) ·{' '}
                        {item.durationMs}ms
                      </p>
                    </div>
                  </div>
                  <a
                    href={item.url}
                    download={item.outputName}
                    className={CONTROL_BTN}
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Download</span>
                  </a>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function DataPanel() {
  const [from, setFrom] = useState<DataFormat>('json')
  const [to, setTo] = useState<DataFormat>('yaml')
  const [pretty, setPretty] = useState(true)
  const [input, setInput] = useState(SAMPLE_JSON)

  const { output, error } = useMemo(() => {
    try {
      return { output: convertData(input, from, to, pretty), error: null }
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Parse error' }
    }
  }, [input, from, to, pretty])

  const swapFormats = () => {
    if (output && !error) setInput(output)
    setFrom(to)
    setTo(from)
  }

  const downloadOutput = () => {
    if (!output) return
    const ext = DATA_FORMATS.find((f) => f.id === to)?.ext ?? 'txt'
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `converted.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Source data format"
            value={from}
            onChange={(e) => setFrom(e.target.value as DataFormat)}
            className="rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            {DATA_FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                From: {f.label}
              </option>
            ))}
          </select>

          <button type="button" onClick={swapFormats} aria-label="Swap formats" className={CONTROL_BTN}>
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            <span>Swap</span>
          </button>

          <select
            aria-label="Target data format"
            value={to}
            onChange={(e) => setTo(e.target.value as DataFormat)}
            className="rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            {DATA_FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                To: {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {to === 'json' && (
            <button type="button" onClick={() => setPretty((p) => !p)} className={CONTROL_BTN}>
              <span>{pretty ? 'Pretty' : 'Minified'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setFrom('json')
              setInput(SAMPLE_JSON)
            }}
            className={CONTROL_BTN}
          >
            <span>Sample</span>
          </button>
          <CopyButton value={output} />
          <button type="button" onClick={downloadOutput} disabled={!output} className={CONTROL_BTN}>
            <Download className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
            Input ({from.toUpperCase()})
          </span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste JSON, YAML, CSV, TSV, XML, or .env..."
            className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-xs font-mono text-neutral-100 placeholder:text-neutral-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
            Output ({to.toUpperCase()})
          </span>
          <textarea
            readOnly
            value={error ? `Error: ${error}` : output}
            rows={12}
            spellCheck={false}
            className={`w-full rounded-lg border p-3 text-xs font-mono focus-visible:outline-none ${
              error
                ? 'border-red-900/70 bg-red-950/30 text-red-300'
                : 'border-neutral-800 bg-neutral-950/70 text-neutral-200'
            }`}
          />
        </div>
      </div>
    </div>
  )
}

function TextPanel() {
  const [mode, setMode] = useState<TextTransform>('base64-encode')
  const [input, setInput] = useState('BuiltWhileBroke: local-first tools.')
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    transformText(input, mode)
      .then((res) => {
        if (!cancelled) {
          setOutput(res)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOutput('')
          setError(err instanceof Error ? err.message : 'Transform failed.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [input, mode])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select
          aria-label="Text transformation mode"
          value={mode}
          onChange={(e) => setMode(e.target.value as TextTransform)}
          className="rounded-md border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
        >
          {TEXT_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <CopyButton value={output} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={9}
          spellCheck={false}
          placeholder="Enter text, JWT, Markdown, HTML, or encoded string..."
          className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-xs font-mono text-neutral-100 placeholder:text-neutral-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
        />
        <textarea
          readOnly
          value={error ? `Error: ${error}` : output}
          rows={9}
          spellCheck={false}
          className={`w-full rounded-lg border p-3 text-xs font-mono focus-visible:outline-none ${
            error
              ? 'border-red-900/70 bg-red-950/30 text-red-300'
              : 'border-neutral-800 bg-neutral-950/70 text-neutral-200'
          }`}
        />
      </div>
    </div>
  )
}

function ColorPanel() {
  const [raw, setRaw] = useState('#f59e0b')

  const { parsed, error } = useMemo(() => {
    try {
      return { parsed: parseAndConvertColor(raw), error: null }
    } catch (err) {
      return { parsed: null, error: err instanceof Error ? err.message : 'Invalid color.' }
    }
  }, [raw])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="color"
          aria-label="Color picker"
          value={parsed?.hex ?? '#f59e0b'}
          onChange={(e) => setRaw(e.target.value)}
          className="h-10 w-12 cursor-pointer rounded-md border border-neutral-800 bg-neutral-950 p-1"
        />
        <input
          type="text"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="#f59e0b or rgb(245, 158, 11)"
          className="flex-1 min-w-[220px] rounded-md border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm font-mono text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
        />
      </div>

      {error && (
        <div className="rounded-md border border-red-900/70 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {parsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className="rounded-lg border border-neutral-800 p-5 flex flex-col justify-between min-h-[156px]"
            style={{ backgroundColor: parsed.hex }}
          >
            <span className="inline-flex w-fit rounded bg-neutral-950/80 px-2 py-0.5 text-xs font-mono text-neutral-100">
              {parsed.hex.toUpperCase()}
            </span>
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="rounded bg-neutral-950/85 px-2 py-1 text-neutral-100">
                vs #09090b: {parsed.contrastOnDark}:1
              </span>
              <span className="rounded bg-neutral-950/85 px-2 py-1 text-neutral-100">
                vs #ffffff: {parsed.contrastOnLight}:1
              </span>
            </div>
          </div>

          <div className="divide-y divide-neutral-800/80 rounded-lg border border-neutral-800 bg-neutral-950/70">
            {[
              { label: 'HEX', val: parsed.hex },
              { label: 'RGB', val: parsed.rgb },
              { label: 'HSL', val: parsed.hsl },
              { label: 'OKLCH', val: parsed.oklch },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div>
                  <span className="text-[11px] font-mono text-neutral-400 mr-3">{row.label}</span>
                  <span className="text-xs font-mono text-neutral-100">{row.val}</span>
                </div>
                <CopyButton value={row.val} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function UnitsPanel() {
  const [category, setCategory] = useState<UnitCategory>('bytes')
  const [fromUnit, setFromUnit] = useState('mb')
  const [toUnit, setToUnit] = useState('mib')
  const [amount, setAmount] = useState('256')
  const [unixInput, setUnixInput] = useState(() => String(Math.floor(Date.now() / 1000)))

  const units = UNIT_GROUPS[category]

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next)
    const group = UNIT_GROUPS[next]
    setFromUnit(group[0].id)
    setToUnit(group[Math.min(1, group.length - 1)].id)
  }

  const converted = useMemo(() => {
    const num = Number(amount)
    if (!amount.trim() || !Number.isFinite(num)) return ''
    try {
      const res = convertUnit(num, category, fromUnit, toUnit)
      return Number(res.toPrecision(8)).toString()
    } catch {
      return ''
    }
  }, [amount, category, fromUnit, toUnit])

  const parsedDate = useMemo(() => {
    const raw = unixInput.trim()
    if (!raw) return null
    const asNum = Number(raw)
    const date = Number.isFinite(asNum)
      ? new Date(raw.length > 11 ? asNum : asNum * 1000)
      : new Date(raw)
    if (Number.isNaN(date.getTime())) return null
    return {
      iso: date.toISOString(),
      utc: date.toUTCString(),
      unixSec: Math.floor(date.getTime() / 1000),
      unixMs: date.getTime(),
    }
  }, [unixInput])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-950/70 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200">Unit Converter</span>
          <select
            aria-label="Unit category"
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value as UnitCategory)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            <option value="bytes">Data Size</option>
            <option value="length">Length</option>
            <option value="temperature">Temperature</option>
            <option value="time">Duration</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-mono text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          />
          <select
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            readOnly
            value={converted}
            className="rounded-md border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-sm font-mono text-amber-400 focus-visible:outline-none"
          />
          <select
            value={toUnit}
            onChange={(e) => setToUnit(e.target.value)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-950/70 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200">Timestamp Converter</span>
          <button
            type="button"
            onClick={() => setUnixInput(String(Math.floor(Date.now() / 1000)))}
            className={CONTROL_BTN}
          >
            Now
          </button>
        </div>
        <input
          type="text"
          value={unixInput}
          onChange={(e) => setUnixInput(e.target.value)}
          placeholder="Unix seconds, ms, or ISO 8601"
          className="w-full rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-mono text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
        />
        {parsedDate ? (
          <div className="divide-y divide-neutral-800/80 rounded-md border border-neutral-800 bg-neutral-900/50 text-xs font-mono">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-neutral-400">ISO 8601</span>
              <span className="text-neutral-200">{parsedDate.iso}</span>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-neutral-400">UTC</span>
              <span className="text-neutral-200">{parsedDate.utc}</span>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-neutral-400">Unix (s / ms)</span>
              <span className="text-neutral-200">
                {parsedDate.unixSec} / {parsedDate.unixMs}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-neutral-400">Enter a valid Unix timestamp or ISO date.</p>
        )}
      </div>
    </div>
  )
}
