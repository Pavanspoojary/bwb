import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Download, RotateCw, Trash2 } from 'lucide-react'
import { FileDropzone } from '../FileDropzone'
import { formatBytes } from '../../lib/converters/images'
import { writeZip } from '../../lib/converters/zip'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

async function renderThumbnails(file: File, scale = 0.45): Promise<{ url: string; width: number; height: number }[]> {
  const pdfjsLib = await import('pdfjs-dist')
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default

  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjsLib.getDocument({ data })
  const pdf = await loadingTask.promise
  try {
    const out: { url: string; width: number; height: number }[] = []
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const base = page.getViewport({ scale: 1 })
      const vp = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(vp.width))
      canvas.height = Math.max(1, Math.round(vp.height))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D unavailable')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise
      out.push({ url: canvas.toDataURL('image/jpeg', 0.82), width: base.width, height: base.height })
    }
    return out
  } finally {
    await loadingTask.destroy()
  }
}

function parsePageRange(input: string, maxPages: number): number[] {
  const picked = new Set<number>()
  for (const part of input.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed)
    if (range) {
      const start = Math.max(1, Number(range[1]))
      const end = Math.min(maxPages, Number(range[2]))
      for (let i = start; i <= end; i++) picked.add(i - 1)
    } else if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed)
      if (n >= 1 && n <= maxPages) picked.add(n - 1)
    }
  }
  return [...picked].sort((a, b) => a - b)
}

/* ------------------------------------------------------------- Merge PDF -- */

interface MergeItem {
  id: string
  file: File
  pages: number
}

export function MergePdfTool() {
  const [items, setItems] = useState<MergeItem[]>([])
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [outSize, setOutSize] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setError('')
    const { PDFDocument } = await import('pdf-lib')
    const added: MergeItem[] = []
    for (const file of Array.from(files)) {
      try {
        const doc = await PDFDocument.load(await file.arrayBuffer())
        added.push({ id: crypto.randomUUID(), file, pages: doc.getPageCount() })
      } catch {
        setError(`Could not read ${file.name}. Encrypted or invalid PDF.`)
      }
    }
    setItems((prev) => [...prev, ...added])
    setOutUrl('')
  }

  const move = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir
    if (nextIdx < 0 || nextIdx >= items.length) return
    setItems((prev) => {
      const copy = [...prev]
      const [item] = copy.splice(idx, 1)
      copy.splice(nextIdx, 0, item)
      return copy
    })
    setOutUrl('')
  }

  const merge = async () => {
    if (items.length < 2) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const merged = await PDFDocument.create()
      for (const item of items) {
        const src = await PDFDocument.load(await item.file.arrayBuffer())
        const pages = await merged.copyPages(src, src.getPageIndices())
        pages.forEach((p) => merged.addPage(p))
      }
      const bytes = await merged.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutSize(blob.size)
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return URL.createObjectURL(blob)
      })
    } catch {
      setError('Failed to merge PDFs.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        multiple
        compact={items.length > 0}
        label={items.length > 0 ? 'Add more PDFs' : 'Choose PDFs'}
        hint={items.length > 0 ? 'Drop more PDFs to append' : 'or drag and drop PDFs here'}
        onFiles={(files) => void addFiles(files)}
      />
      {items.length >= 2 && (
        <div className="flex justify-end">
          <button type="button" onClick={() => void merge()} disabled={busy} className={PRIMARY_BTN}>
            <span>{busy ? 'Merging...' : `Merge ${items.length} PDFs`}</span>
          </button>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      {items.length > 0 && (
        <ul className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950">
          {items.map((item, idx) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
              <div className="min-w-0">
                <p className="truncate font-medium text-neutral-100">{item.file.name}</p>
                <p className="text-neutral-400">{item.pages} {item.pages === 1 ? 'page' : 'pages'} · {formatBytes(item.file.size)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Move up" disabled={idx === 0} onClick={() => move(idx, -1)} className="rounded p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                <button type="button" aria-label="Move down" disabled={idx === items.length - 1} onClick={() => move(idx, 1)} className="rounded p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                <button type="button" aria-label="Remove" onClick={() => { setItems((p) => p.filter((x) => x.id !== item.id)); setOutUrl('') }} className="rounded p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"><Trash2 className="size-3.5" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {outUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Merged PDF ready · {formatBytes(outSize)}</span>
          <a href={outUrl} download="merged.pdf" className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download merged.pdf</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- Split PDF -- */

export function SplitPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [thumbs, setThumbs] = useState<{ url: string }[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [rangeText, setRangeText] = useState('')
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [outName, setOutName] = useState('extracted.pdf')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const loadPdf = async (f: File) => {
    setBusy(true)
    setError('')
    setOutUrl('')
    try {
      const rendered = await renderThumbnails(f)
      setFile(f)
      setThumbs(rendered)
      setSelected(new Set(rendered.map((_, i) => i)))
      setRangeText(`1-${rendered.length}`)
    } catch {
      setError('Could not read PDF pages.')
    } finally {
      setBusy(false)
    }
  }

  const togglePage = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
    setOutUrl('')
  }

  const extractSingle = async () => {
    if (!file || selected.size === 0) return
    setBusy(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(await file.arrayBuffer())
      const dest = await PDFDocument.create()
      const indices = [...selected].sort((a, b) => a - b)
      const pages = await dest.copyPages(src, indices)
      pages.forEach((p) => dest.addPage(p))
      const bytes = await dest.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutName('extracted.pdf')
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } finally {
      setBusy(false)
    }
  }

  const splitToZip = async () => {
    if (!file || selected.size === 0) return
    setBusy(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(await file.arrayBuffer())
      const indices = [...selected].sort((a, b) => a - b)
      const entries = await Promise.all(
        indices.map(async (idx) => {
          const single = await PDFDocument.create()
          const [p] = await single.copyPages(src, [idx])
          single.addPage(p)
          return { name: `page-${idx + 1}.pdf`, data: await single.save() }
        }),
      )
      const zip = await writeZip(entries)
      setOutName('split-pages.zip')
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(zip) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={thumbs.length > 0}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? file.name : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) void loadPdf(f) }}
      />
      {thumbs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={rangeText}
            onChange={(e) => {
              setRangeText(e.target.value)
              setSelected(new Set(parsePageRange(e.target.value, thumbs.length)))
            }}
            aria-label="Page range"
            placeholder="e.g. 1-3, 5"
            className={`${CONTROL} w-36`}
          />
          <button type="button" onClick={() => void extractSingle()} disabled={busy || selected.size === 0} className={PRIMARY_BTN}>
            <span>Extract {selected.size} {selected.size === 1 ? 'page' : 'pages'}</span>
          </button>
          <button type="button" onClick={() => void splitToZip()} disabled={busy || selected.size === 0} className={SECONDARY_BTN}>
            <span>Split to ZIP</span>
          </button>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      {thumbs.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {thumbs.map((t, i) => (
            <button
              key={i}
              type="button"
              onClick={() => togglePage(i)}
              className={`rounded-lg border p-1.5 text-center transition-colors ${
                selected.has(i) ? 'border-brand-accent bg-brand-accent/10' : 'border-neutral-800 bg-neutral-950 opacity-50'
              }`}
            >
              <img src={t.url} alt={`Page ${i + 1}`} className="w-full rounded border border-neutral-800 bg-white" />
              <span className="mt-1 block text-[11px] text-neutral-300">Page {i + 1}</span>
            </button>
          ))}
        </div>
      )}

      {outUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">{outName} ready</span>
          <a href={outUrl} download={outName} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download {outName}</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------- Organize PDF -- */

interface OrganizedPage {
  origIndex: number
  rotation: number
  url: string
}

export function OrganizePdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<OrganizedPage[]>([])
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const loadPdf = async (f: File) => {
    setBusy(true)
    setError('')
    setOutUrl('')
    try {
      const rendered = await renderThumbnails(f)
      setFile(f)
      setPages(rendered.map((t, i) => ({ origIndex: i, rotation: 0, url: t.url })))
    } catch {
      setError('Could not load PDF.')
    } finally {
      setBusy(false)
    }
  }

  const saveOrganized = async () => {
    if (!file || pages.length === 0) return
    setBusy(true)
    try {
      const { PDFDocument, degrees } = await import('pdf-lib')
      const src = await PDFDocument.load(await file.arrayBuffer())
      const dest = await PDFDocument.create()
      const copied = await dest.copyPages(src, pages.map((p) => p.origIndex))
      copied.forEach((p, idx) => {
        const extra = pages[idx].rotation
        if (extra) p.setRotation(degrees((p.getRotation().angle + extra) % 360))
        dest.addPage(p)
      })
      const bytes = await dest.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={pages.length > 0}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? file.name : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) void loadPdf(f) }}
      />
      {pages.length > 0 && (
        <div className="flex justify-end">
          <button type="button" onClick={() => void saveOrganized()} disabled={busy} className={PRIMARY_BTN}>
            <span>{busy ? 'Saving...' : 'Export organized PDF'}</span>
          </button>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      {pages.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {pages.map((p, idx) => (
            <div key={`${p.origIndex}-${idx}`} className="rounded-xl border border-neutral-800 bg-neutral-950 p-2">
              <div className="overflow-hidden rounded border border-neutral-800 bg-white">
                <img src={p.url} alt={`Page ${p.origIndex + 1}`} style={{ transform: `rotate(${p.rotation}deg)` }} className="w-full transition-transform" />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-400">
                <span>P.{p.origIndex + 1}</span>
                <div className="flex items-center gap-0.5">
                  <button type="button" aria-label="Rotate 90" onClick={() => { setPages((prev) => prev.map((x, i) => (i === idx ? { ...x, rotation: (x.rotation + 90) % 360 } : x))); setOutUrl('') }} className="rounded p-1 hover:bg-neutral-800 hover:text-white"><RotateCw className="size-3.5" /></button>
                  <button type="button" aria-label="Move left" disabled={idx === 0} onClick={() => { setPages((prev) => { const c = [...prev]; [c[idx - 1], c[idx]] = [c[idx], c[idx - 1]]; return c }); setOutUrl('') }} className="rounded p-1 hover:bg-neutral-800 hover:text-white disabled:opacity-30"><ArrowUp className="size-3.5 -rotate-90" /></button>
                  <button type="button" aria-label="Delete page" disabled={pages.length <= 1} onClick={() => { setPages((prev) => prev.filter((_, i) => i !== idx)); setOutUrl('') }} className="rounded p-1 hover:bg-neutral-800 hover:text-white disabled:opacity-30"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {outUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Organized PDF ready</span>
          <a href={outUrl} download="organized.pdf" className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download organized.pdf</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------- Sign PDF -- */

export function SignPdfTool() {
  const sigCanvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const draggingPos = useRef(false)
  const [sigPreview, setSigPreview] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [thumbs, setThumbs] = useState<{ url: string; width: number; height: number }[]>([])
  const [pageIdx, setPageIdx] = useState(0)
  const [pos, setPos] = useState<{ xPct: number; yPct: number }>({ xPct: 0.65, yPct: 0.82 })
  const [sigWidthPct, setSigWidthPct] = useState(22)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const loadPdf = async (f: File) => {
    setBusy(true)
    setError('')
    setOutUrl('')
    try {
      const rendered = await renderThumbnails(f, 1.0)
      setFile(f)
      setThumbs(rendered)
      setPageIdx(0)
    } catch {
      setError('Could not load PDF.')
    } finally {
      setBusy(false)
    }
  }

  const pointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    }
  }

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = sigCanvasRef.current?.getContext('2d')
    if (!ctx) return
    drawing.current = true
    const { x, y } = pointerPos(e)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = sigCanvasRef.current?.getContext('2d')
    if (!ctx) return
    const { x, y } = pointerPos(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const endDraw = () => {
    if (!drawing.current) return
    drawing.current = false
    const c = sigCanvasRef.current
    if (c) setSigPreview(c.toDataURL('image/png'))
  }

  const clearSig = () => {
    const c = sigCanvasRef.current
    if (!c) return
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height)
    setSigPreview('')
    setOutUrl('')
  }

  const updatePreviewPos = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const xPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const yPct = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    setPos({ xPct, yPct })
    setOutUrl('')
  }

  const stampSignature = async () => {
    const c = sigCanvasRef.current
    if (!file || !c) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const sigBlob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'))
      if (!sigBlob) throw new Error('Signature empty')
      const doc = await PDFDocument.load(await file.arrayBuffer())
      const png = await doc.embedPng(await sigBlob.arrayBuffer())
      const page = doc.getPage(pageIdx)
      const { width, height } = page.getSize()
      const drawW = (width * sigWidthPct) / 100
      const drawH = drawW * (c.height / c.width)
      const x = Math.max(0, Math.min(width - drawW, pos.xPct * width - drawW / 2))
      const y = Math.max(0, Math.min(height - drawH, (1 - pos.yPct) * height - drawH / 2))
      page.drawImage(png, { x, y, width: drawW, height: drawH })
      const bytes = await doc.save()
      const outBlob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(outBlob) })
    } catch {
      setError('Could not stamp signature onto PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={thumbs.length > 0}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? file.name : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) void loadPdf(f) }}
      />
      {thumbs.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Target page" value={pageIdx} onChange={(e) => setPageIdx(Number(e.target.value))} className={CONTROL}>
            {thumbs.map((_, i) => <option key={i} value={i}>Page {i + 1}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Size</span>
            <input type="range" min="10" max="45" value={sigWidthPct} onChange={(e) => { setSigWidthPct(Number(e.target.value)); setOutUrl('') }} className="w-20 accent-brand-accent" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>X {Math.round(pos.xPct * 100)}%</span>
            <input type="range" min="0" max="100" value={Math.round(pos.xPct * 100)} onChange={(e) => { setPos((p) => ({ ...p, xPct: Number(e.target.value) / 100 })); setOutUrl('') }} className="w-20 accent-brand-accent" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Y {Math.round(pos.yPct * 100)}%</span>
            <input type="range" min="0" max="100" value={Math.round(pos.yPct * 100)} onChange={(e) => { setPos((p) => ({ ...p, yPct: Number(e.target.value) / 100 })); setOutUrl('') }} className="w-20 accent-brand-accent" />
          </label>
          <button type="button" onClick={() => void stampSignature()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Signing...' : 'Apply signature & save'}</span>
          </button>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      <div className={thumbs[pageIdx] ? 'grid gap-4 md:grid-cols-2' : 'mx-auto w-full max-w-md'}>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Draw your signature</span>
            <button type="button" onClick={clearSig} className="underline hover:text-white">Clear</button>
          </div>
          <canvas
            ref={sigCanvasRef}
            width={420}
            height={160}
            onPointerDown={startDraw}
            onPointerMove={moveDraw}
            onPointerUp={endDraw}
            onPointerLeave={endDraw}
            className="w-full touch-none rounded-xl border border-neutral-800 bg-white cursor-crosshair"
          />
        </div>

        {thumbs[pageIdx] && (
          <div className="space-y-2">
            <span className="block text-xs text-neutral-400">Click or drag on page to place signature</span>
            <div
              role="button"
              tabIndex={0}
              onPointerDown={(e) => {
                draggingPos.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                updatePreviewPos(e)
              }}
              onPointerMove={(e) => {
                if (draggingPos.current) updatePreviewPos(e)
              }}
              onPointerUp={() => { draggingPos.current = false }}
              onPointerCancel={() => { draggingPos.current = false }}
              className="relative touch-none cursor-crosshair overflow-hidden rounded-xl border border-neutral-800 bg-white"
            >
              <img src={thumbs[pageIdx].url} alt={`Page ${pageIdx + 1} preview`} className="pointer-events-none w-full select-none" />
              <div
                style={{ left: `${pos.xPct * 100}%`, top: `${pos.yPct * 100}%`, width: `${sigWidthPct}%` }}
                className="pointer-events-none absolute aspect-[420/160] -translate-x-1/2 -translate-y-1/2 rounded border-2 border-dashed border-sky-500 bg-sky-500/10"
              >
                {sigPreview && <img src={sigPreview} alt="" className="h-full w-full object-contain" />}
              </div>
            </div>
          </div>
        )}
      </div>

      {outUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Signed PDF ready</span>
          <a href={outUrl} download="signed.pdf" className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download signed.pdf</span>
          </a>
        </div>
      )}
    </div>
  )
}
