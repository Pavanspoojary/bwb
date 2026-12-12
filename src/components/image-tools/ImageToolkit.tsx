import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { FileDropzone } from '../FileDropzone'
import { formatBytes } from '../../lib/converters/images'
import { writeZip } from '../../lib/converters/zip'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'

function loadImg(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ img, url })
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not decode image.')) }
    img.src = url
  })
}

/* --------------------------------------------------- Batch Image Compressor */

interface CompressedItem {
  name: string
  origSize: number
  outSize: number
  url: string
  data: Uint8Array
}

export function BatchCompressImageTool({ defaultTargetKb }: { defaultTargetKb?: number } = {}) {
  const [files, setFiles] = useState<File[]>([])
  const [quality, setQuality] = useState(80)
  const [targetKb, setTargetKb] = useState<number>(defaultTargetKb ?? 0)
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp')

  useEffect(() => {
    setTargetKb(defaultTargetKb ?? 0)
  }, [defaultTargetKb])
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<CompressedItem[]>([])
  const [zipUrl, setZipUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => {
    results.forEach((r) => URL.revokeObjectURL(r.url))
    if (zipUrl) URL.revokeObjectURL(zipUrl)
  }, [results, zipUrl])

  const compressAll = async () => {
    if (!files.length) return
    setBusy(true)
    setError('')
    results.forEach((r) => URL.revokeObjectURL(r.url))
    if (zipUrl) URL.revokeObjectURL(zipUrl)
    setResults([])
    setZipUrl('')

    try {
      const ext = format === 'image/webp' ? 'webp' : format === 'image/jpeg' ? 'jpg' : 'png'
      const out: CompressedItem[] = []
      for (const f of files) {
        const { img, url } = await loadImg(f)
        try {
          const canvas = document.createElement('canvas')
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('Canvas unavailable')
          if (format === 'image/jpeg') {
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
          }
          ctx.drawImage(img, 0, 0)
          const blob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob((b) => (b ? res(b) : rej(new Error('Encode failed'))), format, quality / 100),
          )
          const data = new Uint8Array(await blob.arrayBuffer())
          const name = f.name.replace(/\.[^.]+$/, `.${ext}`)
          out.push({ name, origSize: f.size, outSize: blob.size, url: URL.createObjectURL(blob), data })
        } finally {
          URL.revokeObjectURL(url)
        }
      }
      setResults(out)
      if (out.length > 1) {
        const zipBlob = await writeZip(out.map((r) => ({ name: r.name, data: r.data })))
        setZipUrl(URL.createObjectURL(zipBlob))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Compression failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/*"
        multiple
        disabled={busy}
        compact={files.length > 0}
        label={files.length ? 'Add more images' : 'Choose images'}
        hint={files.length ? `${files.length} image(s) queued` : 'or drag and drop PNG, JPG, WebP, AVIF here'}
        onFiles={(list) => { setFiles((p) => [...p, ...Array.from(list)]); setResults([]) }}
      />
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Output format" value={format} onChange={(e) => setFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')} className={CONTROL}>
            <option value="image/webp">WebP (Smallest)</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Target KB</span>
            <input
              type="number"
              min={0}
              max={10000}
              placeholder="Auto"
              value={targetKb || ''}
              onChange={(e) => setTargetKb(Math.max(0, Number(e.target.value) || 0))}
              className={`${CONTROL} w-20`}
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Quality {quality}%</span>
            <input type="range" min={30} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-24 accent-brand-accent" />
          </label>
          <button type="button" onClick={() => setFiles([])} className="text-xs text-neutral-400 underline hover:text-white">Clear</button>
          <button
            type="button"
            onClick={() => {
              if (targetKb <= 0) { void compressAll(); return }
              void (async () => {
                setBusy(true); setError(''); setResults([]); setZipUrl('')
                try {
                  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp'
                  const mime = format === 'image/png' ? 'image/jpeg' : format
                  const maxBytes = targetKb * 1024
                  const out: { name: string; origSize: number; outSize: number; url: string; data: Uint8Array }[] = []
                  for (const f of files) {
                    const { img, url } = await loadImg(f)
                    let scale = 1
                    let bestBlob: Blob | null = null
                    for (let attempt = 0; attempt < 8; attempt++) {
                      const canvas = document.createElement('canvas')
                      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
                      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
                      const ctx = canvas.getContext('2d')!
                      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
                      const q = Math.max(0.25, quality / 100 - attempt * 0.1)
                      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, q))
                      bestBlob = blob
                      if (blob.size <= maxBytes) break
                      if (q <= 0.3) scale *= 0.8
                    }
                    URL.revokeObjectURL(url)
                    if (bestBlob) {
                      const outName = f.name.replace(/\.[^.]+$/, '') + `.${ext}`
                      const bytes = new Uint8Array(await bestBlob.arrayBuffer())
                      out.push({ name: outName, origSize: f.size, outSize: bestBlob.size, url: URL.createObjectURL(bestBlob), data: bytes })
                    }
                  }
                  setResults(out)
                  if (out.length > 1) {
                    const zipBlob = await writeZip(out.map((o) => ({ name: o.name, data: o.data })))
                    setZipUrl(URL.createObjectURL(zipBlob))
                  }
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Compression failed')
                } finally {
                  setBusy(false)
                }
              })()
            }}
            disabled={busy}
            className={`${PRIMARY_BTN} ml-auto`}
          >
            <span>{busy ? 'Compressing...' : targetKb > 0 ? `Compress <= ${targetKb} KB` : `Compress ${files.length} image${files.length > 1 ? 's' : ''}`}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {results.length > 0 && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <ul className="divide-y divide-neutral-800/70">
            {results.map((r, i) => {
              const saved = Math.round(((r.origSize - r.outSize) / r.origSize) * 100)
              return (
                <li key={`${r.name}-${i}`} className="flex items-center justify-between gap-3 py-2 text-xs">
                  <span className="truncate text-neutral-200">{r.name}</span>
                  <span className="shrink-0 text-neutral-400">
                    {formatBytes(r.origSize)} → {formatBytes(r.outSize)} ({saved >= 0 ? `-${saved}%` : `+${Math.abs(saved)}%`})
                  </span>
                  <a href={r.url} download={r.name} className="shrink-0 text-brand-signal underline">Download</a>
                </li>
              )
            })}
          </ul>
          {zipUrl && (
            <div className="flex justify-end pt-2">
              <a href={zipUrl} download="compressed-images.zip" className={PRIMARY_BTN}>
                <Download className="size-3.5" aria-hidden="true" />
                <span>Download all (ZIP)</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------------- Image Cropper -- */

type AspectPreset = 'free' | '1:1' | '16:9' | '4:5' | '9:16' | 'circle'

export function CropImageTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [dims, setDims] = useState({ w: 0, h: 0 })
  const [aspect, setAspect] = useState<AspectPreset>('free')
  const [crop, setCrop] = useState({ x: 10, y: 10, w: 80, h: 80 })
  const [outUrl, setOutUrl] = useState('')

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])
  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const onFile = async (f: File) => {
    setFile(f)
    setOutUrl('')
    const { img, url } = await loadImg(f)
    setDims({ w: img.naturalWidth, h: img.naturalHeight })
    setPreviewUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return url })
    setCrop({ x: 10, y: 10, w: 80, h: 80 })
  }

  const applyAspect = (next: AspectPreset) => {
    setAspect(next)
    setOutUrl('')
    if (next === 'free' || !dims.w || !dims.h) return
    const ratio = next === '1:1' || next === 'circle' ? 1 : next === '16:9' ? 16 / 9 : next === '4:5' ? 4 / 5 : 9 / 16
    const imgRatio = dims.w / dims.h
    let wPct = 70
    let hPct = (wPct * imgRatio) / ratio
    if (hPct > 90) {
      hPct = 80
      wPct = (hPct * ratio) / imgRatio
    }
    setCrop({ x: (100 - wPct) / 2, y: (100 - hPct) / 2, w: Math.round(wPct), h: Math.round(hPct) })
  }

  const exportCrop = async () => {
    if (!file) return
    const { img, url } = await loadImg(file)
    try {
      const sx = Math.round((crop.x / 100) * img.naturalWidth)
      const sy = Math.round((crop.y / 100) * img.naturalHeight)
      const sw = Math.max(1, Math.round((crop.w / 100) * img.naturalWidth))
      const sh = Math.max(1, Math.round((crop.h / 100) * img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = sw
      canvas.height = sh
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      if (aspect === 'circle') {
        ctx.beginPath()
        ctx.arc(sw / 2, sh / 2, Math.min(sw, sh) / 2, 0, Math.PI * 2)
        ctx.clip()
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
      const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej()), 'image/png'))
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/*"
        compact={Boolean(file)}
        label={file ? 'Change image' : 'Choose image'}
        hint={file ? `${file.name} (${dims.w}×${dims.h})` : 'or drag and drop an image to crop'}
        onFiles={(files) => { const f = files[0]; if (f) void onFile(f) }}
      />
      {previewUrl && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['free', '1:1', '16:9', '4:5', '9:16', 'circle'] as AspectPreset[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => applyAspect(a)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${aspect === a ? 'bg-brand-accent text-brand-ink' : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'}`}
              >
                {a === 'free' ? 'Freeform' : a === 'circle' ? 'Circle' : a}
              </button>
            ))}
            <button type="button" onClick={() => void exportCrop()} className={`${PRIMARY_BTN} ml-auto`}>
              <span>Crop & export PNG</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
            <div className="relative mx-auto overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
              <img src={previewUrl} alt="Crop preview" className="max-h-80 w-auto select-none" />
              <div
                style={{ left: `${crop.x}%`, top: `${crop.y}%`, width: `${crop.w}%`, height: `${crop.h}%` }}
                className={`pointer-events-none absolute border-2 border-brand-signal bg-brand-signal/10 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] ${aspect === 'circle' ? 'rounded-full' : 'rounded-sm'}`}
              />
            </div>

            <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-400">
              <label className="block space-y-1">
                <span>X: {Math.round(crop.x)}%</span>
                <input type="range" min={0} max={Math.max(0, 100 - crop.w)} value={crop.x} onChange={(e) => { setCrop((c) => ({ ...c, x: Number(e.target.value) })); setOutUrl('') }} className="w-full accent-brand-accent" />
              </label>
              <label className="block space-y-1">
                <span>Y: {Math.round(crop.y)}%</span>
                <input type="range" min={0} max={Math.max(0, 100 - crop.h)} value={crop.y} onChange={(e) => { setCrop((c) => ({ ...c, y: Number(e.target.value) })); setOutUrl('') }} className="w-full accent-brand-accent" />
              </label>
              <label className="block space-y-1">
                <span>Width: {Math.round(crop.w)}%</span>
                <input type="range" min={10} max={100 - crop.x} value={crop.w} onChange={(e) => { setCrop((c) => ({ ...c, w: Number(e.target.value) })); setOutUrl('') }} className="w-full accent-brand-accent" />
              </label>
              <label className="block space-y-1">
                <span>Height: {Math.round(crop.h)}%</span>
                <input type="range" min={10} max={100 - crop.y} value={crop.h} onChange={(e) => { setCrop((c) => ({ ...c, h: Number(e.target.value) })); setOutUrl('') }} className="w-full accent-brand-accent" />
              </label>
            </div>
          </div>
        </div>
      )}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Cropped PNG ready</span>
          <a href={outUrl} download={file.name.replace(/\.[^.]+$/, '-cropped.png')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download cropped PNG</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------- Screenshot Mockup --- */

const BG_PRESETS = [
  { id: 'obsidian', label: 'Obsidian', from: '#18181b', to: '#09090b' },
  { id: 'ocean', label: 'Ocean', from: '#0f172a', to: '#0e7490' },
  { id: 'emerald', label: 'Emerald', from: '#064e3b', to: '#0f172a' },
  { id: 'sunset', label: 'Sunset', from: '#7c2d12', to: '#4c1d95' },
  { id: 'paper', label: 'Light Slate', from: '#e2e8f0', to: '#cbd5e1' },
]

export function ScreenshotMockupTool() {
  const [file, setFile] = useState<File | null>(null)
  const [bgId, setBgId] = useState('ocean')
  const [frame, setFrame] = useState<'mac-dark' | 'mac-light' | 'minimal'>('mac-dark')
  const [padding, setPadding] = useState(48)
  const [radius, setRadius] = useState(14)
  const [outUrl, setOutUrl] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  useEffect(() => {
    const render = async () => {
      if (!file) return
      const { img, url } = await loadImg(file)
      try {
        const bg = BG_PRESETS.find((b) => b.id === bgId) ?? BG_PRESETS[0]
        const barH = frame === 'minimal' ? 0 : 34
        const cw = img.naturalWidth + padding * 2
        const ch = img.naturalHeight + barH + padding * 2
        const canvas = document.createElement('canvas')
        canvas.width = cw
        canvas.height = ch
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        const grad = ctx.createLinearGradient(0, 0, cw, ch)
        grad.addColorStop(0, bg.from)
        grad.addColorStop(1, bg.to)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, cw, ch)

        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.45)'
        ctx.shadowBlur = 36
        ctx.shadowOffsetY = 18
        ctx.beginPath()
        ctx.roundRect(padding, padding, img.naturalWidth, img.naturalHeight + barH, radius)
        ctx.fillStyle = frame === 'mac-light' ? '#f8fafc' : '#111113'
        ctx.fill()
        ctx.restore()

        ctx.save()
        ctx.beginPath()
        ctx.roundRect(padding, padding, img.naturalWidth, img.naturalHeight + barH, radius)
        ctx.clip()

        if (barH > 0) {
          ctx.fillStyle = frame === 'mac-light' ? '#f1f5f9' : '#18181b'
          ctx.fillRect(padding, padding, img.naturalWidth, barH)
          const dots = ['#ef4444', '#f59e0b', '#22c55e']
          dots.forEach((c, idx) => {
            ctx.beginPath()
            ctx.arc(padding + 18 + idx * 18, padding + barH / 2, 5, 0, Math.PI * 2)
            ctx.fillStyle = c
            ctx.fill()
          })
        }
        ctx.drawImage(img, padding, padding + barH)
        ctx.restore()

        const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej()), 'image/png'))
        setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    void render()
  }, [file, bgId, frame, padding, radius])

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/*"
        compact={Boolean(file)}
        label={file ? 'Change screenshot' : 'Choose screenshot'}
        hint={file ? file.name : 'or drag and drop any screenshot to frame it'}
        onFiles={(files) => { const f = files[0]; if (f) setFile(f) }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Background" value={bgId} onChange={(e) => setBgId(e.target.value)} className={CONTROL}>
            {BG_PRESETS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <select aria-label="Window frame" value={frame} onChange={(e) => setFrame(e.target.value as 'mac-dark' | 'mac-light' | 'minimal')} className={CONTROL}>
            <option value="mac-dark">macOS Dark</option>
            <option value="mac-light">macOS Light</option>
            <option value="minimal">No bar (rounded)</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Padding {padding}px</span>
            <input type="range" min={16} max={96} step={4} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-20 accent-brand-accent" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Radius {radius}px</span>
            <input type="range" min={0} max={28} step={2} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-20 accent-brand-accent" />
          </label>
        </div>
      )}
      {outUrl && file && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <img src={outUrl} alt="Framed screenshot preview" className="mx-auto max-h-96 rounded-lg" />
          <div className="flex justify-end">
            <a href={outUrl} download={file.name.replace(/\.[^.]+$/, '-mockup.png')} className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download mockup PNG</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------- Transparent PNG Key -- */

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export function TransparentPngTool() {
  const [file, setFile] = useState<File | null>(null)
  const [srcUrl, setSrcUrl] = useState('')
  const [targetHex, setTargetHex] = useState('#ffffff')
  const [tolerance, setTolerance] = useState(32)
  const [softEdge, setSoftEdge] = useState(true)
  const [outUrl, setOutUrl] = useState('')
  const [dims, setDims] = useState({ w: 0, h: 0 })

  useEffect(() => () => { if (srcUrl) URL.revokeObjectURL(srcUrl) }, [srcUrl])
  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const processImage = async (f: File, hex: string, tol: number, soft: boolean) => {
    const { img, url } = await loadImg(f)
    setDims({ w: img.naturalWidth, h: img.naturalHeight })
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const px = data.data
    const [tr, tg, tb] = hexToRgb(hex)
    const maxDist = tol * 1.732
    const feather = soft ? Math.max(8, maxDist * 0.35) : 0
    for (let i = 0; i < px.length; i += 4) {
      const dr = px[i] - tr
      const dg = px[i + 1] - tg
      const db = px[i + 2] - tb
      const dist = Math.sqrt(dr * dr + dg * dg + db * db)
      if (dist <= maxDist) {
        px[i + 3] = 0
      } else if (soft && dist <= maxDist + feather) {
        const factor = (dist - maxDist) / feather
        px[i + 3] = Math.round(px[i + 3] * factor)
      }
    }
    ctx.putImageData(data, 0, 0)
    URL.revokeObjectURL(url)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/png'))
    if (blob) {
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    }
  }

  useEffect(() => {
    if (file) void processImage(file, targetHex, tolerance, softEdge)
  }, [file, targetHex, tolerance, softEdge])

  const handleLoadFile = async (f: File) => {
    setFile(f)
    const nextSrc = URL.createObjectURL(f)
    setSrcUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return nextSrc })
    const { img, url } = await loadImg(f)
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    URL.revokeObjectURL(url)
    setTargetHex(rgbToHex(r, g, b))
  }

  const pickColorFromClick = async (e: React.MouseEvent<HTMLImageElement>) => {
    if (!file) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = Math.min(dims.w - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * dims.w)))
    const ny = Math.min(dims.h - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * dims.h)))
    const { img, url } = await loadImg(file)
    const canvas = document.createElement('canvas')
    canvas.width = dims.w
    canvas.height = dims.h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const [r, g, b] = ctx.getImageData(nx, ny, 1, 1).data
    URL.revokeObjectURL(url)
    setTargetHex(rgbToHex(r, g, b))
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/*"
        label="Drop PNG, JPG, or WebP to remove background"
        hint="Click any color on the preview to make it transparent"
        onFiles={(list) => { if (list[0]) void handleLoadFile(list[0]) }}
      />
      {file && (
        <div className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-neutral-300">
              <span>Key color</span>
              <input
                type="color"
                value={targetHex}
                onChange={(e) => setTargetHex(e.target.value)}
                className="h-7 w-9 cursor-pointer rounded border border-neutral-700 bg-transparent"
              />
              <span className="font-mono text-[11px] text-neutral-400">{targetHex}</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-300">
              <span>Tolerance {tolerance}</span>
              <input
                type="range"
                min={5}
                max={110}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-28 accent-brand-accent"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-300">
              <input type="checkbox" checked={softEdge} onChange={(e) => setSoftEdge(e.target.checked)} className="accent-brand-accent" />
              <span>Feather edges</span>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11px] text-neutral-400">Original (click color to pick)</p>
              <img
                src={srcUrl}
                alt="Original source image"
                onClick={(e) => void pickColorFromClick(e)}
                className="max-h-72 w-full cursor-crosshair rounded-lg border border-neutral-800 object-contain bg-neutral-900"
              />
            </div>
            <div>
              <p className="mb-1.5 text-[11px] text-neutral-400">Transparent PNG preview</p>
              <div
                className="flex max-h-72 min-h-36 items-center justify-center rounded-lg border border-neutral-800 p-2"
                style={{ backgroundImage: 'repeating-conic-gradient(#262626 0% 25%, #171717 0% 50%)', backgroundSize: '16px 16px' }}
              >
                {outUrl && <img src={outUrl} alt="Transparent PNG output" className="max-h-68 w-full object-contain" />}
              </div>
            </div>
          </div>
          {outUrl && (
            <div className="flex justify-end">
              <a href={outUrl} download={file.name.replace(/\.[^.]+$/, '-transparent.png')} className={PRIMARY_BTN}>
                <Download className="size-3.5" aria-hidden="true" />
                <span>Download transparent PNG</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* --------------------------------------------------- Color Palette Extractor -- */

interface Swatch {
  hex: string
  rgb: string
  r: number
  g: number
  b: number
}

export function ColorPaletteTool() {
  const [preview, setPreview] = useState('')
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [copiedKey, setCopiedKey] = useState('')

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const extract = async (f: File) => {
    const objUrl = URL.createObjectURL(f)
    setPreview((prev) => { if (prev) URL.revokeObjectURL(prev); return objUrl })
    const { img, url } = await loadImg(f)
    const size = 96
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, size, size)
    URL.revokeObjectURL(url)
    const px = ctx.getImageData(0, 0, size, size).data
    const buckets = new Map<string, { count: number; r: number; g: number; b: number }>()
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue
      const qr = Math.round(px[i] / 16) * 16
      const qg = Math.round(px[i + 1] / 16) * 16
      const qb = Math.round(px[i + 2] / 16) * 16
      const k = `${qr},${qg},${qb}`
      const cur = buckets.get(k)
      if (cur) {
        cur.count += 1
        cur.r += px[i]
        cur.g += px[i + 1]
        cur.b += px[i + 2]
      } else {
        buckets.set(k, { count: 1, r: px[i], g: px[i + 1], b: px[i + 2] })
      }
    }
    const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count)
    const picked: Swatch[] = []
    for (const item of sorted) {
      const r = Math.min(255, Math.round(item.r / item.count))
      const g = Math.min(255, Math.round(item.g / item.count))
      const b = Math.min(255, Math.round(item.b / item.count))
      const tooClose = picked.some((s) => Math.hypot(s.r - r, s.g - g, s.b - b) < 38)
      if (tooClose) continue
      picked.push({ hex: rgbToHex(r, g, b), rgb: `rgb(${r}, ${g}, ${b})`, r, g, b })
      if (picked.length === 6) break
    }
    setSwatches(picked)
  }

  const copyValue = (key: string, text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey((c) => (c === key ? '' : c)), 1400)
  }

  const cssVars = `:root {\n${swatches.map((s, i) => `  --color-${i + 1}: ${s.hex};`).join('\n')}\n}`

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/*"
        label="Drop an image to extract its color palette"
        hint="Returns dominant HEX, RGB, and copy-ready CSS variables"
        onFiles={(list) => { if (list[0]) void extract(list[0]) }}
      />
      {swatches.length > 0 && (
        <div className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          {preview && <img src={preview} alt="Analyzed image preview" className="mx-auto max-h-56 rounded-lg border border-neutral-800 object-contain" />}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {swatches.map((s) => (
              <button
                key={s.hex}
                type="button"
                onClick={() => copyValue(s.hex, s.hex)}
                className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900/70 p-2.5 text-left transition hover:border-neutral-600"
              >
                <span className="size-8 shrink-0 rounded-md border border-white/15" style={{ backgroundColor: s.hex }} />
                <span className="min-w-0">
                  <span className="block font-mono text-xs font-medium text-neutral-100">{copiedKey === s.hex ? 'Copied' : s.hex}</span>
                  <span className="block truncate font-mono text-[10px] text-neutral-400">{s.rgb}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900/50 p-3">
            <pre className="overflow-x-auto font-mono text-[11px] text-neutral-300">{cssVars}</pre>
            <button type="button" onClick={() => copyValue('css', cssVars)} className={`${PRIMARY_BTN} shrink-0`}>
              <span>{copiedKey === 'css' ? 'Copied CSS' : 'Copy CSS'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
