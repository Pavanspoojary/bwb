import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, RefreshCw, RotateCw, Upload } from 'lucide-react'
import { canvasToBlob, loadImage } from '../../lib/id-tools/image-engine'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

/* ------------------------------------------------------ Password Generator -- */

const WORDS = [
  'amber', 'anchor', 'atlas', 'beacon', 'bison', 'blossom', 'boulder', 'breeze', 'canyon', 'cedar',
  'cipher', 'clover', 'cobalt', 'comet', 'coral', 'crater', 'crimson', 'crystal', 'delta', 'drift',
  'ember', 'falcon', 'fjord', 'flint', 'forest', 'fossil', 'frost', 'galaxy', 'glacier', 'granite',
  'harbor', 'hazel', 'horizon', 'indigo', 'island', 'jasper', 'juniper', 'kepler', 'lagoon', 'lantern',
  'laurel', 'lichen', 'lumen', 'meadow', 'meteor', 'mirror', 'monsoon', 'nebula', 'nectar', 'nickel',
  'north', 'obsidian', 'olive', 'onyx', 'orchid', 'osprey', 'pebble', 'pelican', 'photon', 'pioneer',
  'planet', 'plover', 'prism', 'quartz', 'quiver', 'raven', 'redwood', 'ripple', 'river', 'saffron',
  'sequoia', 'shadow', 'signal', 'silver', 'solstice', 'sparrow', 'spruce', 'summit', 'timber', 'topaz',
  'tundra', 'valley', 'velvet', 'vertex', 'violet', 'walnut', 'whisper', 'willow', 'zenith', 'zephyr',
]

function randomIndex(max: number): number {
  const arr = new Uint32Array(1)
  const limit = Math.floor(0xffffffff / max) * max
  let val = 0
  do {
    crypto.getRandomValues(arr)
    val = arr[0]
  } while (val >= limit)
  return val % max
}

export function PasswordGenerator() {
  const [mode, setMode] = useState<'chars' | 'passphrase'>('chars')
  const [length, setLength] = useState(20)
  const [wordCount, setWordCount] = useState(5)
  const [upper, setUpper] = useState(true)
  const [digits, setDigits] = useState(true)
  const [symbols, setSymbols] = useState(true)
  const [seed, setSeed] = useState(0)
  const [copied, setCopied] = useState(false)

  const { value, entropy } = useMemo(() => {
    void seed
    if (mode === 'passphrase') {
      const picked = Array.from({ length: wordCount }, () => WORDS[randomIndex(WORDS.length)])
      return {
        value: picked.join('-'),
        entropy: Math.round(wordCount * Math.log2(WORDS.length)),
      }
    }
    let pool = 'abcdefghijkmnopqrstuvwxyz'
    if (upper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ'
    if (digits) pool += '23456789'
    if (symbols) pool += '!@#$%^&*-_=+?'
    const chars = Array.from({ length }, () => pool[randomIndex(pool.length)])
    return {
      value: chars.join(''),
      entropy: Math.round(length * Math.log2(pool.length)),
    }
  }, [mode, length, wordCount, upper, digits, symbols, seed])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {([
            ['chars', 'Random characters'],
            ['passphrase', 'Passphrase (words)'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === id ? 'bg-brand-accent text-brand-ink' : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-neutral-400">~{entropy} bits entropy</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        <code className="break-all font-mono text-sm text-neutral-100">{value}</code>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setSeed((s) => s + 1)} className={SECONDARY_BTN}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(value)
              setCopied(true)
              setTimeout(() => setCopied(false), 1400)
            }}
            className={PRIMARY_BTN}
          >
            {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {mode === 'chars' ? (
        <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-300">
          <label className="flex items-center gap-2">
            <span>Length {length}</span>
            <input type="range" min="8" max="64" value={length} onChange={(e) => setLength(Number(e.target.value))} className="accent-brand-accent" />
          </label>
          <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="accent-brand-accent" />Uppercase</label>
          <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={digits} onChange={(e) => setDigits(e.target.checked)} className="accent-brand-accent" />Numbers</label>
          <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} className="accent-brand-accent" />Symbols</label>
        </div>
      ) : (
        <label className="flex items-center gap-2 text-xs text-neutral-300">
          <span>Words {wordCount}</span>
          <input type="range" min="3" max="10" value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} className="accent-brand-accent" />
        </label>
      )}
    </div>
  )
}

/* ---------------------------------------------------------- Word Counter -- */

export function WordCounter() {
  const [text, setText] = useState(
    'BuiltWhileBroke runs fast, local-first tools directly in your browser. Zero server uploads, zero accounts, and instant downloads.',
  )

  const stats = useMemo(() => {
    const trimmed = text.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    const chars = text.length
    const charsNoSpaces = text.replace(/\s/g, '').length
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0
    const readMin = Math.max(words ? 1 : 0, Math.ceil(words / 225))
    return { words, chars, charsNoSpaces, sentences, paragraphs, readMin }
  }, [text])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
        {[
          ['Words', stats.words],
          ['Characters', stats.chars],
          ['No spaces', stats.charsNoSpaces],
          ['Sentences', stats.sentences],
          ['Paragraphs', stats.paragraphs],
          ['Read time', `${stats.readMin}m`],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5">
            <div className="text-[11px] text-neutral-400">{label}</div>
            <div className="mt-0.5 text-lg font-semibold text-neutral-100">{val}</div>
          </div>
        ))}
      </div>

      <textarea
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste or type text here..."
        aria-label="Text to analyze"
        className={`${CONTROL} w-full resize-y`}
      />
    </div>
  )
}

/* ----------------------------------------------------- Image Crop & Resize -- */

export function ImageResizerTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [orig, setOrig] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [width, setWidth] = useState(1200)
  const [height, setHeight] = useState(800)
  const [lockRatio, setLockRatio] = useState(true)
  const [rotation, setRotation] = useState(0)
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/webp')
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const loadFile = async (f: File) => {
    setError('')
    try {
      const img = await loadImage(f)
      setFile(f)
      setOrig({ w: img.naturalWidth, h: img.naturalHeight })
      setWidth(img.naturalWidth)
      setHeight(img.naturalHeight)
      setRotation(0)
      setOutUrl('')
    } catch {
      setError('Could not load image.')
    }
  }

  const exportImage = async () => {
    if (!file) return
    const img = await loadImage(file)
    const rotated = rotation % 180 !== 0
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, width)
    canvas.height = Math.max(1, height)
    const ctx = canvas.getContext('2d')!
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate((rotation * Math.PI) / 180)
    const drawW = rotated ? canvas.height : canvas.width
    const drawH = rotated ? canvas.width : canvas.height
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
    const blob = await canvasToBlob(canvas, format, 0.9)
    setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
  }

  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadFile(f) }} />
        <button type="button" onClick={() => inputRef.current?.click()} className={SECONDARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>{file ? 'Change image' : 'Choose image'}</span>
        </button>
        {file && (
          <>
            <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className={SECONDARY_BTN}>
              <RotateCw className="size-3.5" aria-hidden="true" />
              <span>Rotate 90° ({rotation}°)</span>
            </button>
            <button type="button" onClick={() => void exportImage()} className={PRIMARY_BTN}>
              <span>Export {ext.toUpperCase()}</span>
            </button>
          </>
        )}
      </div>

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      {file && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-300">
          <label className="grid gap-1">
            <span>Width (px)</span>
            <input
              type="number"
              min="1"
              max="12000"
              value={width}
              onChange={(e) => {
                const w = Math.max(1, Number(e.target.value))
                setWidth(w)
                if (lockRatio && orig.w > 0) setHeight(Math.max(1, Math.round((w * orig.h) / orig.w)))
              }}
              className={`${CONTROL} w-28`}
            />
          </label>
          <label className="grid gap-1">
            <span>Height (px)</span>
            <input
              type="number"
              min="1"
              max="12000"
              value={height}
              onChange={(e) => {
                const h = Math.max(1, Number(e.target.value))
                setHeight(h)
                if (lockRatio && orig.h > 0) setWidth(Math.max(1, Math.round((h * orig.w) / orig.h)))
              }}
              className={`${CONTROL} w-28`}
            />
          </label>
          <label className="grid gap-1">
            <span>Format</span>
            <select value={format} onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')} className={CONTROL}>
              <option value="image/webp">WebP</option>
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
            </select>
          </label>
          <label className="mt-4 flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} className="accent-brand-accent" />
            <span>Keep aspect ratio</span>
          </label>
        </div>
      )}

      {outUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Resized {width}×{height} {ext.toUpperCase()} ready</span>
          <a href={outUrl} download={`resized.${ext}`} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download resized.{ext}</span>
          </a>
        </div>
      )}
    </div>
  )
}
