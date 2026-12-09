import { useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { ArrowLeftRight, Check, Copy, Download, QrCode, Upload } from 'lucide-react'
import { canvasToBlob, loadImage } from '../../lib/id-tools/image-engine'
import { writeZip } from '../../lib/converters/zip'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

/* ------------------------------------------------------------------ QR -- */

type QrMode = 'text' | 'wifi' | 'vcard'

export function QrCodeGenerator() {
  const [mode, setMode] = useState<QrMode>('text')
  const [text, setText] = useState('https://www.builtwhilebroke.tech')
  const [ssid, setSsid] = useState('')
  const [wifiPass, setWifiPass] = useState('')
  const [wifiSec, setWifiSec] = useState<'WPA' | 'WEP' | 'nopass'>('WPA')
  const [vcName, setVcName] = useState('')
  const [vcEmail, setVcEmail] = useState('')
  const [vcPhone, setVcPhone] = useState('')
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [fg, setFg] = useState('#1c1c1b')
  const [bg, setBg] = useState('#ffffff')
  const [svg, setSvg] = useState('')
  const [pngUrl, setPngUrl] = useState('')
  const [copied, setCopied] = useState(false)

  const payload = useMemo(() => {
    if (mode === 'wifi') return `WIFI:T:${wifiSec};S:${ssid};P:${wifiPass};;`
    if (mode === 'vcard') {
      return ['BEGIN:VCARD', 'VERSION:3.0', `FN:${vcName}`, vcPhone ? `TEL:${vcPhone}` : '', vcEmail ? `EMAIL:${vcEmail}` : '', 'END:VCARD']
        .filter(Boolean)
        .join('\n')
    }
    return text
  }, [mode, text, wifiSec, ssid, wifiPass, vcName, vcPhone, vcEmail])

  useEffect(() => {
    let cancelled = false
    if (!payload.trim()) {
      setSvg('')
      setPngUrl('')
      return
    }
    const opts = { errorCorrectionLevel: ecc, margin: 2, color: { dark: fg, light: bg } }
    Promise.all([
      QRCode.toString(payload, { ...opts, type: 'svg' }),
      QRCode.toDataURL(payload, { ...opts, width: 512 }),
    ])
      .then(([svgOut, dataUrl]) => {
        if (!cancelled) {
          setSvg(svgOut)
          setPngUrl(dataUrl)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSvg('')
          setPngUrl('')
        }
      })
    return () => {
      cancelled = true
    }
  }, [payload, ecc, fg, bg])

  const downloadSvg = () => {
    if (!svg) return
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'qrcode.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['text', 'URL / Text'],
            ['wifi', 'Wi-Fi'],
            ['vcard', 'Contact (vCard)'],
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

        {mode === 'text' && (
          <label className="grid gap-1.5 text-xs text-neutral-400">
            <span>URL or text</span>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="https://example.com"
              className={`${CONTROL} w-full resize-y font-mono`}
            />
          </label>
        )}

        {mode === 'wifi' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-neutral-400">
              <span>Network name (SSID)</span>
              <input value={ssid} onChange={(e) => setSsid(e.target.value)} placeholder="MyWiFi" className={CONTROL} />
            </label>
            <label className="grid gap-1 text-xs text-neutral-400">
              <span>Security</span>
              <select value={wifiSec} onChange={(e) => setWifiSec(e.target.value as 'WPA' | 'WEP' | 'nopass')} className={CONTROL}>
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </label>
            {wifiSec !== 'nopass' && (
              <label className="grid gap-1 text-xs text-neutral-400 sm:col-span-2">
                <span>Password</span>
                <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Password" className={CONTROL} />
              </label>
            )}
          </div>
        )}

        {mode === 'vcard' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-neutral-400 sm:col-span-2">
              <span>Full name</span>
              <input value={vcName} onChange={(e) => setVcName(e.target.value)} placeholder="Alex Morgan" className={CONTROL} />
            </label>
            <label className="grid gap-1 text-xs text-neutral-400">
              <span>Phone</span>
              <input value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} placeholder="+1 555 0100" className={CONTROL} />
            </label>
            <label className="grid gap-1 text-xs text-neutral-400">
              <span>Email</span>
              <input value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} placeholder="alex@example.com" className={CONTROL} />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs text-neutral-400">
            <span>Error correction</span>
            <select value={ecc} onChange={(e) => setEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')} className={CONTROL}>
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Foreground</span>
            <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Background</span>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
          </label>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        {pngUrl ? (
          <img src={pngUrl} alt="Generated QR code" className="size-44 rounded-lg border border-neutral-800 bg-white object-contain" />
        ) : (
          <div className="grid size-44 place-items-center rounded-lg border border-dashed border-neutral-800 text-xs text-neutral-500">
            <QrCode className="size-6 opacity-50" aria-hidden="true" />
          </div>
        )}
        <div className="flex w-full flex-col gap-2">
          {pngUrl && (
            <a href={pngUrl} download="qrcode.png" className={`${PRIMARY_BTN} justify-center`}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download PNG</span>
            </a>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={downloadSvg} disabled={!svg} className={`${SECONDARY_BTN} justify-center`}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              disabled={!svg}
              onClick={() => {
                void navigator.clipboard.writeText(svg)
                setCopied(true)
                setTimeout(() => setCopied(false), 1400)
              }}
              className={`${SECONDARY_BTN} justify-center`}
            >
              {copied ? <Check className="size-3.5 text-brand-signal" /> : <Copy className="size-3.5" />}
              <span>{copied ? 'Copied' : 'Copy SVG'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Diff -- */

interface DiffLine {
  type: 'same' | 'add' | 'del'
  text: string
}

function computeLineDiff(aText: string, bText: string, ignoreWs: boolean): DiffLine[] {
  const aLines = aText.split(/\r?\n/)
  const bLines = bText.split(/\r?\n/)
  const norm = (s: string) => (ignoreWs ? s.trim().replace(/\s+/g, ' ') : s)
  const m = aLines.length
  const n = bLines.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = norm(aLines[i]) === norm(bLines[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (norm(aLines[i]) === norm(bLines[j])) {
      out.push({ type: 'same', text: bLines[j] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: aLines[i++] })
    } else {
      out.push({ type: 'add', text: bLines[j++] })
    }
  }
  while (i < m) out.push({ type: 'del', text: aLines[i++] })
  while (j < n) out.push({ type: 'add', text: bLines[j++] })
  return out
}

export function DiffChecker() {
  const [left, setLeft] = useState('{\n  "name": "builtwhilebroke",\n  "uploads": true,\n  "version": 1\n}')
  const [right, setRight] = useState('{\n  "name": "builtwhilebroke",\n  "uploads": false,\n  "localOnly": true,\n  "version": 2\n}')
  const [ignoreWs, setIgnoreWs] = useState(false)

  const lines = useMemo(() => computeLineDiff(left, right, ignoreWs), [left, right, ignoreWs])
  const added = lines.filter((l) => l.type === 'add').length
  const removed = lines.filter((l) => l.type === 'del').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono text-emerald-400">+{added} added</span>
          <span className="font-mono text-rose-400">-{removed} removed</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-neutral-300">
            <input type="checkbox" checked={ignoreWs} onChange={(e) => setIgnoreWs(e.target.checked)} className="accent-brand-accent" />
            <span>Ignore whitespace</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setLeft(right)
              setRight(left)
            }}
            className={SECONDARY_BTN}
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            <span>Swap</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs text-neutral-400">
          <span>Original</span>
          <textarea rows={7} value={left} onChange={(e) => setLeft(e.target.value)} className={`${CONTROL} w-full resize-y font-mono`} />
        </label>
        <label className="grid gap-1 text-xs text-neutral-400">
          <span>Modified</span>
          <textarea rows={7} value={right} onChange={(e) => setRight(e.target.value)} className={`${CONTROL} w-full resize-y font-mono`} />
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-950 font-mono text-xs">
        {lines.map((line, idx) => (
          <div
            key={idx}
            className={`flex gap-3 px-3 py-1 ${
              line.type === 'add'
                ? 'bg-emerald-950/40 text-emerald-300'
                : line.type === 'del'
                  ? 'bg-rose-950/40 text-rose-300'
                  : 'text-neutral-400'
            }`}
          >
            <span className="w-4 shrink-0 select-none opacity-70">{line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}</span>
            <span className="whitespace-pre-wrap break-all">{line.text || ' '}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ----------------------------------------------------------------- Regex -- */

const REGEX_PRESETS = [
  { label: 'Email', pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.-]+', flags: 'gi' },
  { label: 'URL', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', flags: 'gi' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
  { label: 'ISO Date', pattern: '\\d{4}-\\d{2}-\\d{2}', flags: 'g' },
  { label: 'Hex Color', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g' },
]

export function RegexTester() {
  const [pattern, setPattern] = useState('[\\w.+-]+@[\\w-]+\\.[\\w.-]+')
  const [flags, setFlags] = useState('gi')
  const [sample, setSample] = useState('Contact support@builtwhilebroke.tech or admin@example.org for details.')

  const parsed = useMemo(() => {
    if (!pattern) return { error: null as string | null, matches: [] as RegExpExecArray[] }
    try {
      const safeFlags = flags.includes('g') ? flags : `${flags}g`
      const re = new RegExp(pattern, safeFlags)
      const matches: RegExpExecArray[] = []
      let m: RegExpExecArray | null
      while ((m = re.exec(sample)) !== null) {
        matches.push(m)
        if (m[0] === '') re.lastIndex++
        if (matches.length >= 200) break
      }
      return { error: null, matches }
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Invalid regular expression', matches: [] }
    }
  }, [pattern, flags, sample])

  const segments = useMemo(() => {
    if (parsed.error || parsed.matches.length === 0) return [{ text: sample, hit: false }]
    const out: { text: string; hit: boolean }[] = []
    let cursor = 0
    for (const m of parsed.matches) {
      const start = m.index
      const end = start + m[0].length
      if (start > cursor) out.push({ text: sample.slice(cursor, start), hit: false })
      if (end > start) out.push({ text: sample.slice(start, end), hit: true })
      cursor = end
    }
    if (cursor < sample.length) out.push({ text: sample.slice(cursor), hit: false })
    return out
  }, [sample, parsed])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {REGEX_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setPattern(p.pattern)
              setFlags(p.flags)
            }}
            className={SECONDARY_BTN}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
        <label className="grid gap-1 text-xs text-neutral-400">
          <span>Regular expression</span>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)} className={`${CONTROL} font-mono`} />
        </label>
        <label className="grid gap-1 text-xs text-neutral-400">
          <span>Flags</span>
          <input value={flags} onChange={(e) => setFlags(e.target.value)} placeholder="gi" className={`${CONTROL} font-mono`} />
        </label>
      </div>

      {parsed.error && <p role="alert" className="text-xs text-rose-400">{parsed.error}</p>}

      <label className="grid gap-1 text-xs text-neutral-400">
        <span>Test string ({parsed.matches.length} {parsed.matches.length === 1 ? 'match' : 'matches'})</span>
        <textarea rows={4} value={sample} onChange={(e) => setSample(e.target.value)} className={`${CONTROL} w-full resize-y font-mono`} />
      </label>

      <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs leading-relaxed text-neutral-200 whitespace-pre-wrap break-words">
        {segments.map((seg, i) =>
          seg.hit ? (
            <mark key={i} className="rounded bg-brand-accent/25 px-0.5 text-brand-signal underline decoration-brand-signal/60">
              {seg.text}
            </mark>
          ) : (
            <span key={i}>{seg.text}</span>
          ),
        )}
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- Favicon -- */

function buildIcoFromPngs(entries: { size: number; png: Uint8Array }[]): Uint8Array {
  const headerSize = 6
  const dirSize = 16 * entries.length
  let offset = headerSize + dirSize
  const total = offset + entries.reduce((sum, e) => sum + e.png.byteLength, 0)
  const buf = new Uint8Array(total)
  const view = new DataView(buf.buffer)
  view.setUint16(0, 0, true)
  view.setUint16(2, 1, true)
  view.setUint16(4, entries.length, true)

  entries.forEach((entry, idx) => {
    const base = headerSize + idx * 16
    buf[base] = entry.size >= 256 ? 0 : entry.size
    buf[base + 1] = entry.size >= 256 ? 0 : entry.size
    buf[base + 2] = 0
    buf[base + 3] = 0
    view.setUint16(base + 4, 1, true)
    view.setUint16(base + 6, 32, true)
    view.setUint32(base + 8, entry.png.byteLength, true)
    view.setUint32(base + 12, offset, true)
    buf.set(entry.png, offset)
    offset += entry.png.byteLength
  })
  return buf
}

export function FaviconGenerator() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [bgColor, setBgColor] = useState('#1c1c1b')
  const [rounded, setRounded] = useState(true)
  const [busy, setBusy] = useState(false)
  const [zipUrl, setZipUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (zipUrl) URL.revokeObjectURL(zipUrl) }, [zipUrl])

  const generatePack = async (file: File) => {
    setBusy(true)
    setError('')
    try {
      const img = await loadImage(file)
      const renderPng = async (size: number, opaqueBg: boolean): Promise<Uint8Array> => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')!
        if (opaqueBg) {
          ctx.fillStyle = bgColor
          ctx.fillRect(0, 0, size, size)
        } else if (rounded) {
          const r = size * 0.22
          ctx.beginPath()
          ctx.roundRect(0, 0, size, size, r)
          ctx.clip()
        }
        const side = Math.min(img.naturalWidth, img.naturalHeight)
        const sx = (img.naturalWidth - side) / 2
        const sy = (img.naturalHeight - side) / 2
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
        const blob = await canvasToBlob(canvas, 'image/png', 1)
        return new Uint8Array(await blob.arrayBuffer())
      }

      const [p16, p32, p48, p96, p180, p192, p512] = await Promise.all([
        renderPng(16, false),
        renderPng(32, false),
        renderPng(48, false),
        renderPng(96, false),
        renderPng(180, true),
        renderPng(192, false),
        renderPng(512, false),
      ])

      const ico = buildIcoFromPngs([
        { size: 16, png: p16 },
        { size: 32, png: p32 },
        { size: 48, png: p48 },
      ])

      const manifest = JSON.stringify(
        {
          name: 'My App',
          short_name: 'App',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
          theme_color: bgColor,
          background_color: bgColor,
          display: 'standalone',
        },
        null,
        2,
      )

      const html = [
        '<link rel="icon" href="/favicon.ico" sizes="any" />',
        '<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />',
        '<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />',
        '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />',
        '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />',
        '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
        '<link rel="manifest" href="/manifest.webmanifest" />',
      ].join('\n')

      const enc = new TextEncoder()
      const zipBlob = await writeZip([
        { name: 'favicon.ico', data: ico },
        { name: 'favicon-16x16.png', data: p16 },
        { name: 'favicon-32x32.png', data: p32 },
        { name: 'favicon-48x48.png', data: p48 },
        { name: 'favicon-96x96.png', data: p96 },
        { name: 'apple-touch-icon.png', data: p180 },
        { name: 'icon-192.png', data: p192 },
        { name: 'icon-512.png', data: p512 },
        { name: 'manifest.webmanifest', data: enc.encode(manifest) },
        { name: 'head-tags.html', data: enc.encode(html) },
      ])
      setSourceUrl(URL.createObjectURL(file))
      setZipUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return URL.createObjectURL(zipBlob)
      })
    } catch {
      setError('Could not read that image. Try PNG, JPG, WebP, or SVG.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void generatePack(file)
          }}
        />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>{busy ? 'Generating...' : 'Upload logo image'}</span>
        </button>
        <label className="flex items-center gap-2 text-xs text-neutral-400">
          <span>Apple touch background</span>
          <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
        </label>
        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-neutral-300">
          <input type="checkbox" checked={rounded} onChange={(e) => setRounded(e.target.checked)} className="accent-brand-accent" />
          <span>Rounded corners</span>
        </label>
      </div>

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      {zipUrl && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div className="flex items-center gap-3">
            {sourceUrl && <img src={sourceUrl} alt="Uploaded icon preview" className="size-11 rounded-lg border border-neutral-800 object-cover" />}
            <div>
              <p className="text-xs font-medium text-neutral-100">Favicon &amp; PWA pack ready</p>
              <p className="text-[11px] text-neutral-400">Includes favicon.ico, 16–512px PNGs, apple-touch-icon, manifest &amp; HTML snippet</p>
            </div>
          </div>
          <a href={zipUrl} download="favicons.zip" className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download favicons.zip</span>
          </a>
        </div>
      )}
    </div>
  )
}
