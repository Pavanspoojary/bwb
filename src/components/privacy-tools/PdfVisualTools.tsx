import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { buildJpegPdf, canvasToBlob, loadImage, type JpegPdfPage } from '../../lib/id-tools/image-engine'
import { buildEncryptedJpegPdf } from '../../lib/privacy-tools/crypto-exif'
import { formatBytes } from '../../lib/converters/images'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'

interface Box {
  x: number
  y: number
  w: number
  h: number
}

async function renderPdfPagesToCanvases(
  file: File,
  scale = 1.6
): Promise<{ canvas: HTMLCanvasElement; wPt: number; hPt: number }[]> {
  const pdfjsLib = await import('pdfjs-dist')
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default

  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjsLib.getDocument({ data })
  const pdf = await loadingTask.promise
  try {
    const out: { canvas: HTMLCanvasElement; wPt: number; hPt: number }[] = []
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
      out.push({ canvas, wPt: baseVp.width, hPt: baseVp.height })
    }
    return out
  } finally {
    await loadingTask.destroy()
  }
}

async function canvasesToJpegPages(
  items: { canvas: HTMLCanvasElement; wPt: number; hPt: number }[],
  quality = 0.88
): Promise<JpegPdfPage[]> {
  const pages: JpegPdfPage[] = []
  for (const item of items) {
    const jpg = await canvasToBlob(item.canvas, 'image/jpeg', quality)
    pages.push({
      jpegBytes: new Uint8Array(await jpg.arrayBuffer()),
      widthPx: item.canvas.width,
      heightPx: item.canvas.height,
      pageWidthPt: item.wPt,
      pageHeightPt: item.hPt,
    })
  }
  return pages
}

function applyBoxEffect(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement,
  box: Box,
  mode: 'blur' | 'pixelate' | 'black',
  strength = 14
) {
  const x = Math.round(Math.min(box.x, box.x + box.w))
  const y = Math.round(Math.min(box.y, box.y + box.h))
  const w = Math.max(1, Math.round(Math.abs(box.w)))
  const h = Math.max(1, Math.round(Math.abs(box.h)))

  if (mode === 'black') {
    ctx.fillStyle = '#000000'
    ctx.fillRect(x, y, w, h)
    return
  }

  if (mode === 'blur') {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.filter = `blur(${strength}px)`
    ctx.drawImage(source, 0, 0)
    ctx.restore()
    return
  }

  // Pixelate
  const block = Math.max(4, Math.round(strength))
  const smallW = Math.max(1, Math.round(w / block))
  const smallH = Math.max(1, Math.round(h / block))
  const tmp = document.createElement('canvas')
  tmp.width = smallW
  tmp.height = smallH
  const tctx = tmp.getContext('2d')
  if (!tctx) return
  tctx.drawImage(source, x, y, w, h, 0, 0, smallW, smallH)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(tmp, 0, 0, smallW, smallH, x, y, w, h)
  ctx.restore()
}

export function PdfMetadataRemover() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ name: string; pages: number; size: number; url: string } | null>(null)

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url)
    }
  }, [result])

  const scrub = async (file: File) => {
    setBusy(true)
    try {
      const rendered = await renderPdfPagesToCanvases(file, 1.5)
      const pages = await canvasesToJpegPages(rendered, 0.9)
      const blob = buildJpegPdf(pages)
      const base = file.name.replace(/\.[^.]+$/, '')
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { name: `${base}-clean.pdf`, pages: pages.length, size: blob.size, url: URL.createObjectURL(blob) }
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void scrub(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-400">
          Rebuilds PDF pages into a clean document with /Author, /Creator, /Producer, and timestamps stripped.
        </p>
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>{busy ? 'Scrubbing...' : 'Select PDF'}</span>
        </button>
      </div>

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="font-mono text-xs text-neutral-200">
            {result.name} · {result.pages} {result.pages === 1 ? 'page' : 'pages'} · {formatBytes(result.size)}
          </span>
          <a href={result.url} download={result.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download Clean PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

export function PdfPasswordProtector() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ name: string; size: number; url: string } | null>(null)

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url)
    }
  }, [result])

  const protect = async () => {
    if (!file || !password) return
    setBusy(true)
    try {
      const rendered = await renderPdfPagesToCanvases(file, 1.5)
      const pages = await canvasesToJpegPages(rendered, 0.88)
      const blob = buildEncryptedJpegPdf(pages, password)
      const base = file.name.replace(/\.[^.]+$/, '')
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { name: `${base}-locked.pdf`, size: blob.size, url: URL.createObjectURL(blob) }
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = '' }} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => inputRef.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-4 text-xs font-medium text-neutral-200 hover:border-brand-accent/60">
          <Upload className="size-4 text-brand-signal" aria-hidden="true" />
          <span className="truncate">{file ? `${file.name} (${formatBytes(file.size)})` : 'Select PDF'}</span>
        </button>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Set PDF open password"
          aria-label="PDF open password"
          className={CONTROL}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-neutral-400">Standard PDF 1.4 RC4-128 encryption; viewers prompt for password on open.</span>
        <button type="button" disabled={!file || !password || busy} onClick={() => void protect()} className={PRIMARY_BTN}>
          {busy ? 'Encrypting...' : 'Protect PDF'}
        </button>
      </div>

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="font-mono text-xs text-neutral-200">{result.name} ({formatBytes(result.size)})</span>
          <a href={result.url} download={result.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download Protected PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

export function PdfRedactionTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pages, setPages] = useState<{ canvas: HTMLCanvasElement; wPt: number; hPt: number }[]>([])
  const [pageIdx, setPageIdx] = useState(0)
  const [boxesByPage, setBoxesByPage] = useState<Record<number, Box[]>>({})
  const [draft, setDraft] = useState<Box | null>(null)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState<string | null>(null)
  const startPt = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl)
    }
  }, [outUrl])

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    const page = pages[pageIdx]
    if (!canvas || !page) return
    canvas.width = page.canvas.width
    canvas.height = page.canvas.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(page.canvas, 0, 0)
    const boxes = boxesByPage[pageIdx] ?? []
    for (const b of boxes) applyBoxEffect(ctx, page.canvas, b, 'black')
    if (draft) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fillRect(draft.x, draft.y, draft.w, draft.h)
    }
  }, [boxesByPage, draft, pageIdx, pages])

  useEffect(() => {
    redraw()
  }, [redraw])

  const loadPdf = async (file: File) => {
    setBusy(true)
    try {
      const rendered = await renderPdfPagesToCanvases(file, 1.5)
      setPages(rendered)
      setPageIdx(0)
      setBoxesByPage({})
    } finally {
      setBusy(false)
    }
  }

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }
  }

  const exportRedacted = async () => {
    if (pages.length === 0) return
    setBusy(true)
    try {
      const flattened = pages.map((p, idx) => {
        const c = document.createElement('canvas')
        c.width = p.canvas.width
        c.height = p.canvas.height
        const ctx = c.getContext('2d')!
        ctx.drawImage(p.canvas, 0, 0)
        for (const b of boxesByPage[idx] ?? []) applyBoxEffect(ctx, p.canvas, b, 'black')
        return { canvas: c, wPt: p.wPt, hPt: p.hPt }
      })
      const jpgPages = await canvasesToJpegPages(flattened, 0.9)
      const blob = buildJpegPdf(jpgPages)
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return URL.createObjectURL(blob)
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadPdf(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
            <Upload className="size-3.5" aria-hidden="true" />
            <span>{pages.length ? 'Change PDF' : 'Load PDF'}</span>
          </button>
          {pages.length > 1 && (
            <div className="flex items-center gap-1 text-xs font-mono text-neutral-300">
              <button type="button" disabled={pageIdx === 0} onClick={() => setPageIdx((i) => i - 1)} className={CONTROL}>Prev</button>
              <span className="px-2">Page {pageIdx + 1}/{pages.length}</span>
              <button type="button" disabled={pageIdx === pages.length - 1} onClick={() => setPageIdx((i) => i + 1)} className={CONTROL}>Next</button>
            </div>
          )}
        </div>
        {pages.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBoxesByPage((prev) => ({ ...prev, [pageIdx]: (prev[pageIdx] ?? []).slice(0, -1) }))}
              className={CONTROL}
            >
              Undo
            </button>
            <button type="button" disabled={busy} onClick={() => void exportRedacted()} className={PRIMARY_BTN}>
              Export Redacted PDF
            </button>
          </div>
        )}
      </div>

      {pages.length > 0 && (
        <div className="overflow-auto rounded-xl border border-neutral-800 bg-neutral-950 p-2">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              const pt = toLocal(e)
              startPt.current = pt
              setDraft({ x: pt.x, y: pt.y, w: 0, h: 0 })
            }}
            onPointerMove={(e) => {
              if (!startPt.current) return
              const pt = toLocal(e)
              setDraft({ x: startPt.current.x, y: startPt.current.y, w: pt.x - startPt.current.x, h: pt.y - startPt.current.y })
            }}
            onPointerUp={() => {
              if (draft && (Math.abs(draft.w) > 4 || Math.abs(draft.h) > 4)) {
                setBoxesByPage((prev) => ({ ...prev, [pageIdx]: [...(prev[pageIdx] ?? []), draft] }))
              }
              startPt.current = null
              setDraft(null)
            }}
            className="mx-auto max-h-[460px] w-auto touch-none cursor-crosshair"
          />
        </div>
      )}

      {outUrl && (
        <a href={outUrl} download="redacted.pdf" className={PRIMARY_BTN}>
          <Download className="size-3.5" aria-hidden="true" />
          <span>Download Redacted PDF</span>
        </a>
      )}
    </div>
  )
}

function ImageRegionEditor({
  defaultMode,
  allowModeSwitch,
  autoDetectFaces,
  buttonLabel,
  downloadName,
}: {
  defaultMode: 'blur' | 'pixelate' | 'black'
  allowModeSwitch: boolean
  autoDetectFaces?: boolean
  buttonLabel: string
  downloadName: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [mode, setMode] = useState<'blur' | 'pixelate' | 'black'>(defaultMode)
  const [strength, setStrength] = useState(16)
  const [boxes, setBoxes] = useState<Box[]>([])
  const [draft, setDraft] = useState<Box | null>(null)
  const [outUrl, setOutUrl] = useState<string | null>(null)
  const startPt = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl)
    }
  }, [outUrl])

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    for (const b of boxes) applyBoxEffect(ctx, img, b, mode, strength)
    if (draft) {
      ctx.strokeStyle = '#d7f51b'
      ctx.lineWidth = Math.max(2, img.naturalWidth / 300)
      ctx.strokeRect(draft.x, draft.y, draft.w, draft.h)
    }
  }, [boxes, draft, img, mode, strength])

  useEffect(() => {
    redraw()
  }, [redraw])

  const handleLoad = async (file: File) => {
    const loaded = await loadImage(file)
    setImg(loaded)
    setBoxes([])
    if (autoDetectFaces && 'FaceDetector' in window) {
      try {
        const Detector = (window as unknown as { FaceDetector: new () => { detect: (img: HTMLImageElement) => Promise<{ boundingBox: DOMRectReadOnly }[]> } }).FaceDetector
        const detected = await new Detector().detect(loaded)
        if (detected.length > 0) {
          setBoxes(detected.map((d) => ({ x: d.boundingBox.x, y: d.boundingBox.y, w: d.boundingBox.width, h: d.boundingBox.height })))
        }
      } catch {
        // Fallback to manual drag boxes.
      }
    }
  }

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }
  }

  const exportPng = async () => {
    if (!canvasRef.current) return
    const blob = await canvasToBlob(canvasRef.current, 'image/png')
    setOutUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(blob)
    })
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleLoad(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
            <Upload className="size-3.5" aria-hidden="true" />
            <span>{img ? 'Change Image' : buttonLabel}</span>
          </button>
          {allowModeSwitch && (
            <select aria-label="Censor mode" value={mode} onChange={(e) => setMode(e.target.value as 'blur' | 'pixelate' | 'black')} className={CONTROL}>
              <option value="blur">Blur</option>
              <option value="pixelate">Pixelate</option>
              <option value="black">Solid Black</option>
            </select>
          )}
          {mode !== 'black' && (
            <label className="flex items-center gap-2 text-xs text-neutral-400">
              <span>Strength</span>
              <input type="range" min={6} max={36} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="accent-brand-accent" />
            </label>
          )}
        </div>
        {img && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setBoxes((b) => b.slice(0, -1))} className={CONTROL}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => void exportPng()} className={PRIMARY_BTN}>
              Export Clean PNG
            </button>
          </div>
        )}
      </div>

      {img && (
        <div className="overflow-auto rounded-xl border border-neutral-800 bg-neutral-950 p-2">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              const pt = toLocal(e)
              startPt.current = pt
              setDraft({ x: pt.x, y: pt.y, w: 0, h: 0 })
            }}
            onPointerMove={(e) => {
              if (!startPt.current) return
              const pt = toLocal(e)
              setDraft({ x: startPt.current.x, y: startPt.current.y, w: pt.x - startPt.current.x, h: pt.y - startPt.current.y })
            }}
            onPointerUp={() => {
              if (draft && (Math.abs(draft.w) > 4 || Math.abs(draft.h) > 4)) {
                setBoxes((prev) => [...prev, draft])
              }
              startPt.current = null
              setDraft(null)
            }}
            className="mx-auto max-h-[420px] w-auto touch-none cursor-crosshair"
          />
        </div>
      )}

      {outUrl && (
        <a href={outUrl} download={downloadName} className={PRIMARY_BTN}>
          <Download className="size-3.5" aria-hidden="true" />
          <span>Download {downloadName}</span>
        </a>
      )}
    </div>
  )
}

export function FaceBlurTool() {
  return (
    <ImageRegionEditor
      defaultMode="blur"
      allowModeSwitch
      autoDetectFaces
      buttonLabel="Select Photo"
      downloadName="faces-blurred.png"
    />
  )
}

export function ScreenshotCensorTool() {
  return (
    <ImageRegionEditor
      defaultMode="pixelate"
      allowModeSwitch
      buttonLabel="Select Screenshot"
      downloadName="screenshot-censored.png"
    />
  )
}

export function DocumentWatermarkTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('CONFIDENTIAL')
  const [opacity, setOpacity] = useState(25)
  const [tiled, setTiled] = useState(true)
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<{ url: string; name: string; size: number } | null>(null)

  useEffect(() => {
    return () => {
      if (out) URL.revokeObjectURL(out.url)
    }
  }, [out])

  const stampCanvas = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.globalAlpha = opacity / 100
    ctx.fillStyle = '#52525b'
    const fontSize = Math.max(18, Math.round(canvas.width / 16))
    ctx.font = `700 ${fontSize}px Inter, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    if (tiled) {
      const stepX = Math.max(180, fontSize * text.length * 0.85)
      const stepY = Math.max(140, fontSize * 3)
      for (let y = 0; y < canvas.height + stepY; y += stepY) {
        for (let x = 0; x < canvas.width + stepX; x += stepX) {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(-Math.PI / 5)
          ctx.fillText(text, 0, 0)
          ctx.restore()
        }
      }
    } else {
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate(-Math.PI / 5)
      ctx.fillText(text, 0, 0)
    }
    ctx.restore()
  }

  const handleFile = async (file: File) => {
    setBusy(true)
    try {
      const base = file.name.replace(/\.[^.]+$/, '')
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const rendered = await renderPdfPagesToCanvases(file, 1.5)
        rendered.forEach((p) => stampCanvas(p.canvas))
        const pages = await canvasesToJpegPages(rendered, 0.9)
        const blob = buildJpegPdf(pages)
        setOut((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { url: URL.createObjectURL(blob), name: `${base}-watermarked.pdf`, size: blob.size }
        })
      } else {
        const img = await loadImage(file)
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')?.drawImage(img, 0, 0)
        stampCanvas(canvas)
        const blob = await canvasToBlob(canvas, 'image/png')
        setOut((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { url: URL.createObjectURL(blob), name: `${base}-watermarked.png`, size: blob.size }
        })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="image/*,application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = '' }} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Watermark text</span>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} className={CONTROL} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span className="flex justify-between"><span>Opacity</span><span className="font-mono text-neutral-200">{opacity}%</span></span>
          <input type="range" min={10} max={70} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="mt-2 accent-brand-accent" />
        </label>
        <div className="flex items-end justify-between gap-2">
          <label className="flex items-center gap-2 pb-2 text-xs text-neutral-300">
            <input type="checkbox" checked={tiled} onChange={(e) => setTiled(e.target.checked)} className="accent-brand-accent" />
            <span>Tiled</span>
          </label>
          <button type="button" disabled={busy || !text.trim()} onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
            <Upload className="size-3.5" aria-hidden="true" />
            <span>{busy ? 'Stamping...' : 'Select Image / PDF'}</span>
          </button>
        </div>
      </div>

      {out && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="font-mono text-xs text-neutral-200">{out.name} ({formatBytes(out.size)})</span>
          <a href={out.url} download={out.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download</span>
          </a>
        </div>
      )}
    </div>
  )
}
