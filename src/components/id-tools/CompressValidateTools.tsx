import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Download, Upload, XCircle } from 'lucide-react'
import { buildJpegPdf, canvasToBlob, compressCanvasToTargetKb, loadImage, type JpegPdfPage } from '../../lib/id-tools/image-engine'
import { formatBytes } from '../../lib/converters/images'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'

export function ImageTargetCompressor() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [targetKb, setTargetKb] = useState(50)
  const [format, setFormat] = useState<'image/jpeg' | 'image/webp'>('image/jpeg')
  const [result, setResult] = useState<{
    name: string
    origSize: number
    outSize: number
    quality: number
    w: number
    h: number
    url: string
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url)
    }
  }, [result])

  const compressFile = async (file: File) => {
    setError(null)
    setBusy(true)
    try {
      const img = await loadImage(file)
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D unavailable.')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)

      const res = await compressCanvasToTargetKb(canvas, targetKb, format)
      const ext = format === 'image/webp' ? 'webp' : 'jpg'
      const base = file.name.replace(/\.[^.]+$/, '')
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return {
          name: `${base}-${targetKb}kb.${ext}`,
          origSize: file.size,
          outSize: res.blob.size,
          quality: res.quality,
          w: res.width,
          h: res.height,
          url: URL.createObjectURL(res.blob),
        }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void compressFile(f)
          e.target.value = ''
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[20, 50, 100, 200].map((kb) => (
            <button
              key={kb}
              type="button"
              onClick={() => setTargetKb(kb)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium ${
                targetKb === kb
                  ? 'bg-brand-accent font-semibold text-brand-ink'
                  : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
              }`}
            >
              {kb} KB
            </button>
          ))}
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Custom KB</span>
            <input
              type="number"
              min={5}
              max={5000}
              value={targetKb}
              onChange={(e) => setTargetKb(Math.max(5, Number(e.target.value) || 50))}
              className={`${CONTROL} w-20 font-mono`}
            />
          </label>
          <select aria-label="Output format" value={format} onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/webp')} className={CONTROL}>
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>

        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>{busy ? 'Compressing...' : 'Select Image'}</span>
        </button>
      </div>

      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div className="flex items-center gap-3">
            <img src={result.url} alt={result.name} className="size-14 rounded border border-neutral-800 object-cover" />
            <div>
              <p className="text-sm font-semibold text-neutral-100">{result.name}</p>
              <p className="font-mono text-xs text-neutral-400">
                {formatBytes(result.origSize)} to <strong className="text-brand-signal">{formatBytes(result.outSize)}</strong> · {result.w}x{result.h} · Q{result.quality}%
              </p>
            </div>
          </div>
          <a href={result.url} download={result.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download</span>
          </a>
        </div>
      )}
    </div>
  )
}

export function PdfTargetCompressor() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [targetKb, setTargetKb] = useState(200)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ name: string; origSize: number; outSize: number; pages: number; url: string } | null>(null)

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url)
    }
  }, [result])

  const compressPdf = async (file: File) => {
    setError(null)
    setBusy(true)
    setProgress('Loading PDF engine...')
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default

      const data = new Uint8Array(await file.arrayBuffer())
      const loadingTask = pdfjsLib.getDocument({ data })
      const pdf = await loadingTask.promise

      try {
        const maxBytes = targetKb * 1024
        const attempts = [
          { scale: 1.5, quality: 0.78 },
          { scale: 1.25, quality: 0.62 },
          { scale: 1.0, quality: 0.48 },
          { scale: 0.85, quality: 0.35 },
          { scale: 0.7, quality: 0.25 },
        ]

        let finalBlob: Blob | null = null
        for (let a = 0; a < attempts.length; a++) {
          const { scale, quality } = attempts[a]
          setProgress(`Pass ${a + 1}/${attempts.length} (${Math.round(quality * 100)}% quality)...`)
          const pages: JpegPdfPage[] = []

          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i)
            const baseVp = page.getViewport({ scale: 1 })
            const vp = page.getViewport({ scale })
            const canvas = document.createElement('canvas')
            canvas.width = Math.max(1, Math.round(vp.width))
            canvas.height = Math.max(1, Math.round(vp.height))
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('Canvas 2D unavailable.')
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise

            const jpg = await canvasToBlob(canvas, 'image/jpeg', quality)
            pages.push({
              jpegBytes: new Uint8Array(await jpg.arrayBuffer()),
              widthPx: canvas.width,
              heightPx: canvas.height,
              pageWidthPt: baseVp.width,
              pageHeightPt: baseVp.height,
            })
          }

          finalBlob = buildJpegPdf(pages)
          if (finalBlob.size <= maxBytes) break
        }

        if (!finalBlob) throw new Error('Could not compress PDF.')
        const base = file.name.replace(/\.[^.]+$/, '')
        setResult((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return {
            name: `${base}-${targetKb}kb.pdf`,
            origSize: file.size,
            outSize: finalBlob.size,
            pages: pdf.numPages,
            url: URL.createObjectURL(finalBlob),
          }
        })
      } finally {
        await loadingTask.destroy()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF compression failed.')
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void compressPdf(f)
          e.target.value = ''
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[100, 200, 500, 1024].map((kb) => (
            <button
              key={kb}
              type="button"
              onClick={() => setTargetKb(kb)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium ${
                targetKb === kb
                  ? 'bg-brand-accent font-semibold text-brand-ink'
                  : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
              }`}
            >
              {kb >= 1024 ? '1 MB' : `${kb} KB`}
            </button>
          ))}
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Target KB</span>
            <input type="number" min={30} max={20000} value={targetKb} onChange={(e) => setTargetKb(Math.max(30, Number(e.target.value) || 200))} className={`${CONTROL} w-22 font-mono`} />
          </label>
        </div>

        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>{busy ? progress || 'Working...' : 'Select PDF'}</span>
        </button>
      </div>

      <p className="text-xs text-neutral-400">
        Renders PDF pages locally and tunes DPI/JPEG compression to meet strict portal upload size limits.
      </p>

      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div>
            <p className="text-sm font-semibold text-neutral-100">{result.name}</p>
            <p className="font-mono text-xs text-neutral-400">
              {result.pages} {result.pages === 1 ? 'page' : 'pages'} · {formatBytes(result.origSize)} to{' '}
              <strong className="text-brand-signal">{formatBytes(result.outSize)}</strong>
            </p>
          </div>
          <a href={result.url} download={result.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

interface VisaRule {
  id: string
  label: string
  minW: number
  minH: number
  ratio: number
  maxKb: number
}

const VISA_RULES: VisaRule[] = [
  { id: 'us', label: 'US Visa (DS-160 · 1:1 square · min 600x600 px · <= 240 KB)', minW: 600, minH: 600, ratio: 1, maxKb: 240 },
  { id: 'schengen', label: 'Schengen / India / UK (35x45 mm · 7:9 · min 413x531 px · <= 500 KB)', minW: 413, minH: 531, ratio: 35 / 45, maxKb: 500 },
  { id: 'canada', label: 'Canada Visa (35x45 mm / 50x70 mm · min 420x540 px · <= 4 MB)', minW: 420, minH: 540, ratio: 35 / 45, maxKb: 4096 },
]

export function VisaDimensionChecker() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [ruleId, setRuleId] = useState('us')
  const [checks, setChecks] = useState<{ label: string; pass: boolean; detail: string }[] | null>(null)

  const rule = VISA_RULES.find((r) => r.id === ruleId) ?? VISA_RULES[0]

  const inspectFile = async (file: File) => {
    const img = await loadImage(file)
    const ratio = img.naturalWidth / img.naturalHeight
    const ratioOk = Math.abs(ratio - rule.ratio) <= 0.06
    const sizeKb = file.size / 1024

    // Check top-left/top-right corner brightness for plain light background
    const c = document.createElement('canvas')
    c.width = 40
    c.height = 40
    const ctx = c.getContext('2d')
    let bgBright = true
    if (ctx) {
      ctx.drawImage(img, 0, 0, 40, 40)
      const tl = ctx.getImageData(1, 1, 1, 1).data
      const tr = ctx.getImageData(38, 1, 1, 1).data
      const lumL = 0.299 * tl[0] + 0.587 * tl[1] + 0.114 * tl[2]
      const lumR = 0.299 * tr[0] + 0.587 * tr[1] + 0.114 * tr[2]
      bgBright = lumL > 185 && lumR > 185
    }

    setChecks([
      {
        label: 'Minimum pixel resolution',
        pass: img.naturalWidth >= rule.minW && img.naturalHeight >= rule.minH,
        detail: `${img.naturalWidth}x${img.naturalHeight} px (required >= ${rule.minW}x${rule.minH} px)`,
      },
      {
        label: 'Aspect ratio match',
        pass: ratioOk,
        detail: `${ratio.toFixed(2)} (expected ${rule.ratio.toFixed(2)})`,
      },
      {
        label: 'File size limit',
        pass: sizeKb <= rule.maxKb,
        detail: `${Math.round(sizeKb)} KB (max ${rule.maxKb} KB)`,
      },
      {
        label: 'Light background corners',
        pass: bgBright,
        detail: bgBright ? 'Top corners appear light/uniform' : 'Top corners appear dark or patterned',
      },
    ])
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void inspectFile(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select aria-label="Visa standard" value={ruleId} onChange={(e) => setRuleId(e.target.value)} className={`${CONTROL} flex-1 min-w-60`}>
          {VISA_RULES.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
        <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>Check Photo</span>
        </button>
      </div>

      {checks && (
        <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950">
          {checks.map((c) => (
            <div key={c.label} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                {c.pass ? <CheckCircle2 className="size-4 text-emerald-300" aria-hidden="true" /> : <XCircle className="size-4 text-red-300" aria-hidden="true" />}
                <span className="font-medium text-neutral-100">{c.label}</span>
              </div>
              <span className="font-mono text-neutral-400">{c.detail}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const PORTAL_RULES = [
  { id: 'upsc-photo', label: 'UPSC Photo (JPG, 20–300 KB, >= 350x350 px)', ext: ['jpg', 'jpeg'], minKb: 20, maxKb: 300, minW: 350, minH: 350 },
  { id: 'upsc-sig', label: 'UPSC Signature (JPG, 20–300 KB, >= 140x60 px)', ext: ['jpg', 'jpeg'], minKb: 20, maxKb: 300, minW: 140, minH: 60 },
  { id: 'ssc-photo', label: 'SSC Photo (JPG, 20–50 KB)', ext: ['jpg', 'jpeg'], minKb: 20, maxKb: 50, minW: 100, minH: 120 },
  { id: 'pdf-doc', label: 'Portal PDF Upload (PDF, <= 500 KB)', ext: ['pdf'], minKb: 1, maxKb: 500, minW: 0, minH: 0 },
]

export function UploadRequirementValidator() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [presetId, setPresetId] = useState('upsc-photo')
  const [minKb, setMinKb] = useState(20)
  const [maxKb, setMaxKb] = useState(300)
  const [allowedExt, setAllowedExt] = useState('jpg, jpeg')
  const [results, setResults] = useState<{ label: string; pass: boolean; detail: string }[] | null>(null)

  const applyPreset = (id: string) => {
    setPresetId(id)
    const found = PORTAL_RULES.find((r) => r.id === id)
    if (found) {
      setMinKb(found.minKb)
      setMaxKb(found.maxKb)
      setAllowedExt(found.ext.join(', '))
    }
  }

  const validateFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    const allowed = allowedExt.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    const sizeKb = file.size / 1024
    const rule = PORTAL_RULES.find((r) => r.id === presetId)

    const out: { label: string; pass: boolean; detail: string }[] = [
      {
        label: 'File extension',
        pass: allowed.length === 0 || allowed.includes(ext),
        detail: `.${ext || 'none'} (allowed: ${allowed.join(', ')})`,
      },
      {
        label: 'File size range',
        pass: sizeKb >= minKb && sizeKb <= maxKb,
        detail: `${sizeKb.toFixed(1)} KB (required ${minKb}–${maxKb} KB)`,
      },
    ]

    if (file.type.startsWith('image/') && rule && rule.minW > 0) {
      try {
        const img = await loadImage(file)
        out.push({
          label: 'Image dimensions',
          pass: img.naturalWidth >= rule.minW && img.naturalHeight >= rule.minH,
          detail: `${img.naturalWidth}x${img.naturalHeight} px (min ${rule.minW}x${rule.minH} px)`,
        })
      } catch {
        out.push({ label: 'Image dimensions', pass: false, detail: 'Unreadable image' })
      }
    }

    setResults(out)
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void validateFile(f); e.target.value = '' }} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs text-neutral-400 sm:col-span-2">
          <span>Portal preset</span>
          <select value={presetId} onChange={(e) => applyPreset(e.target.value)} className={CONTROL}>
            {PORTAL_RULES.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Min / Max KB</span>
          <div className="flex gap-1.5">
            <input type="number" value={minKb} onChange={(e) => setMinKb(Number(e.target.value) || 0)} className={`${CONTROL} w-full font-mono`} />
            <input type="number" value={maxKb} onChange={(e) => setMaxKb(Number(e.target.value) || 500)} className={`${CONTROL} w-full font-mono`} />
          </div>
        </label>
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Allowed extensions</span>
          <input type="text" value={allowedExt} onChange={(e) => setAllowedExt(e.target.value)} className={`${CONTROL} font-mono`} />
        </label>
      </div>

      <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
        <Upload className="size-3.5" aria-hidden="true" />
        <span>Validate File</span>
      </button>

      {results && (
        <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950">
          {results.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                {r.pass ? <CheckCircle2 className="size-4 text-emerald-300" aria-hidden="true" /> : <XCircle className="size-4 text-red-300" aria-hidden="true" />}
                <span className="font-medium text-neutral-100">{r.label}</span>
              </div>
              <span className="font-mono text-neutral-400">{r.detail}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
