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

/* ----------------------------------------------------------- Compress PDF -- */

type CompressPreset = 'max' | 'balanced' | 'high'
const COMPRESS_PRESETS: Record<CompressPreset, { label: string; scale: number; quality: number }> = {
  max: { label: 'Max compression (smallest)', scale: 1.0, quality: 0.56 },
  balanced: { label: 'Balanced (recommended)', scale: 1.35, quality: 0.74 },
  high: { label: 'High quality', scale: 1.75, quality: 0.86 },
}

export function CompressPdfTool({ defaultTargetKb }: { defaultTargetKb?: number } = {}) {
  const [file, setFile] = useState<File | null>(null)
  const [preset, setPreset] = useState<CompressPreset>(defaultTargetKb ? 'max' : 'balanced')
  const [targetKb, setTargetKb] = useState<number | ''>(defaultTargetKb ?? '')
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [outSize, setOutSize] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (defaultTargetKb) {
      setTargetKb(defaultTargetKb)
      setPreset('max')
    }
  }, [defaultTargetKb])
  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const compress = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default
      const { PDFDocument } = await import('pdf-lib')

      const data = new Uint8Array(await file.arrayBuffer())
      const loadingTask = pdfjsLib.getDocument({ data })
      const src = await loadingTask.promise

      const buildWith = async (scale: number, quality: number) => {
        const out = await PDFDocument.create()
        for (let i = 1; i <= src.numPages; i++) {
          const p = await src.getPage(i)
          const base = p.getViewport({ scale: 1 })
          const vp = p.getViewport({ scale })
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(vp.width))
          canvas.height = Math.max(1, Math.round(vp.height))
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('Canvas unavailable')
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          await p.render({ canvas, canvasContext: ctx, viewport: vp }).promise
          const blob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode failed'))), 'image/jpeg', quality),
          )
          const jpg = await out.embedJpg(await blob.arrayBuffer())
          const page = out.addPage([base.width, base.height])
          page.drawImage(jpg, { x: 0, y: 0, width: base.width, height: base.height })
        }
        return out.save({ useObjectStreams: true })
      }

      let bytes: Uint8Array
      try {
        const cfg = COMPRESS_PRESETS[preset]
        bytes = await buildWith(cfg.scale, cfg.quality)
        const maxBytes = typeof targetKb === 'number' && targetKb > 0 ? targetKb * 1024 : 0
        if (maxBytes > 0 && bytes.byteLength > maxBytes) {
          for (const step of [
            { scale: 0.9, quality: 0.45 },
            { scale: 0.75, quality: 0.35 },
            { scale: 0.6, quality: 0.25 },
          ]) {
            const candidate = await buildWith(step.scale, step.quality)
            if (candidate.byteLength < bytes.byteLength) bytes = candidate
            if (bytes.byteLength <= maxBytes) break
          }
        }
      } finally {
        await loadingTask.destroy()
      }

      const outBlob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutSize(outBlob.size)
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(outBlob) })
    } catch {
      setError('Could not compress this PDF. Ensure it is not password-protected.')
    } finally {
      setBusy(false)
    }
  }

  const savedPct = file && outSize ? Math.round(((file.size - outSize) / file.size) * 100) : 0

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Compression level" value={preset} onChange={(e) => { setPreset(e.target.value as CompressPreset); setOutUrl('') }} className={CONTROL}>
            {Object.entries(COMPRESS_PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Target KB (optional)</span>
            <input
              type="number"
              min={20}
              max={10000}
              placeholder="Any"
              value={targetKb}
              onChange={(e) => { setTargetKb(e.target.value ? Math.max(20, Number(e.target.value)) : ''); setOutUrl('') }}
              className={`${CONTROL} w-20`}
            />
          </label>
          <button type="button" onClick={() => void compress()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Compressing...' : 'Compress PDF'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">
            {formatBytes(file.size)} → {formatBytes(outSize)} ({savedPct >= 0 ? `${savedPct}% smaller` : 'larger at this quality'})
          </span>
          <a href={outUrl} download={file.name.replace(/\.pdf$/i, '-compressed.pdf')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download compressed PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------- Watermark PDF -- */

export function WatermarkPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('CONFIDENTIAL')
  const [opacity, setOpacity] = useState(25)
  const [fontSize, setFontSize] = useState(44)
  const [diagonal, setDiagonal] = useState(true)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const applyWatermark = async () => {
    if (!file || !text.trim()) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib')
      const doc = await PDFDocument.load(await file.arrayBuffer())
      const font = await doc.embedFont(StandardFonts.HelveticaBold)
      const label = text.trim()

      for (const page of doc.getPages()) {
        const { width, height } = page.getSize()
        const textWidth = font.widthOfTextAtSize(label, fontSize)
        page.drawText(label, {
          x: width / 2 - (diagonal ? textWidth * 0.35 : textWidth / 2),
          y: height / 2 - (diagonal ? textWidth * 0.35 : fontSize / 3),
          size: fontSize,
          font,
          color: rgb(0.45, 0.45, 0.48),
          opacity: opacity / 100,
          rotate: degrees(diagonal ? 45 : 0),
        })
      }
      const bytes = await doc.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch {
      setError('Could not watermark this PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? file.name : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            aria-label="Watermark text"
            value={text}
            onChange={(e) => { setText(e.target.value); setOutUrl('') }}
            placeholder="Watermark text"
            className={`${CONTROL} w-44`}
          />
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Opacity {opacity}%</span>
            <input type="range" min="10" max="80" value={opacity} onChange={(e) => { setOpacity(Number(e.target.value)); setOutUrl('') }} className="w-20 accent-brand-accent" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Size {fontSize}</span>
            <input type="range" min="20" max="80" value={fontSize} onChange={(e) => { setFontSize(Number(e.target.value)); setOutUrl('') }} className="w-20 accent-brand-accent" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-300">
            <input type="checkbox" checked={diagonal} onChange={(e) => { setDiagonal(e.target.checked); setOutUrl('') }} className="accent-brand-accent" />
            <span>Diagonal</span>
          </label>
          <button type="button" onClick={() => void applyWatermark()} disabled={busy || !text.trim()} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Applying...' : 'Add watermark'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Watermarked PDF ready</span>
          <a href={outUrl} download={file.name.replace(/\.pdf$/i, '-watermarked.pdf')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download watermarked PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------- Page Numbers PDF -- */

type NumberPos = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'

export function PageNumbersPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [position, setPosition] = useState<NumberPos>('bottom-center')
  const [format, setFormat] = useState<'n' | 'n-of-total' | 'page-n-of-total'>('n-of-total')
  const [startAt, setStartAt] = useState(1)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const stampNumbers = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
      const doc = await PDFDocument.load(await file.arrayBuffer())
      const font = await doc.embedFont(StandardFonts.Helvetica)
      const pages = doc.getPages()
      const total = pages.length + startAt - 1
      const size = 10

      pages.forEach((page, idx) => {
        const num = idx + startAt
        const label =
          format === 'n' ? `${num}` : format === 'n-of-total' ? `${num} / ${total}` : `Page ${num} of ${total}`
        const { width, height } = page.getSize()
        const textW = font.widthOfTextAtSize(label, size)
        const margin = 24
        const x = position.endsWith('left')
          ? margin
          : position.endsWith('right')
            ? width - textW - margin
            : (width - textW) / 2
        const y = position.startsWith('top') ? height - margin - size : margin
        page.drawText(label, { x, y, size, font, color: rgb(0.25, 0.25, 0.28) })
      })

      const bytes = await doc.save()
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch {
      setError('Could not add page numbers to this PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? file.name : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Position" value={position} onChange={(e) => { setPosition(e.target.value as NumberPos); setOutUrl('') }} className={CONTROL}>
            <option value="bottom-center">Bottom center</option>
            <option value="bottom-right">Bottom right</option>
            <option value="bottom-left">Bottom left</option>
            <option value="top-center">Top center</option>
            <option value="top-right">Top right</option>
          </select>
          <select aria-label="Number format" value={format} onChange={(e) => { setFormat(e.target.value as 'n' | 'n-of-total' | 'page-n-of-total'); setOutUrl('') }} className={CONTROL}>
            <option value="n">1, 2, 3...</option>
            <option value="n-of-total">1 / N</option>
            <option value="page-n-of-total">Page 1 of N</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Start at</span>
            <input type="number" min={1} value={startAt} onChange={(e) => { setStartAt(Math.max(1, Number(e.target.value) || 1)); setOutUrl('') }} className={`${CONTROL} w-16`} />
          </label>
          <button type="button" onClick={() => void stampNumbers()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Numbering...' : 'Add page numbers'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Numbered PDF ready</span>
          <a href={outUrl} download={file.name.replace(/\.pdf$/i, '-numbered.pdf')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download numbered PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- Unlock PDF -- */

export function UnlockPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const unlock = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default
      const { PDFDocument } = await import('pdf-lib')

      const data = new Uint8Array(await file.arrayBuffer())
      const loadingTask = pdfjsLib.getDocument({ data, password: password || undefined })
      const src = await loadingTask.promise
      const out = await PDFDocument.create()

      try {
        for (let i = 1; i <= src.numPages; i++) {
          const p = await src.getPage(i)
          const base = p.getViewport({ scale: 1 })
          const vp = p.getViewport({ scale: 2 })
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(vp.width))
          canvas.height = Math.max(1, Math.round(vp.height))
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('Canvas unavailable')
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          await p.render({ canvas, canvasContext: ctx, viewport: vp }).promise
          const blob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode failed'))), 'image/jpeg', 0.92),
          )
          const jpg = await out.embedJpg(await blob.arrayBuffer())
          const page = out.addPage([base.width, base.height])
          page.drawImage(jpg, { x: 0, y: 0, width: base.width, height: base.height })
        }
      } finally {
        await loadingTask.destroy()
      }

      const bytes = await out.save()
      const outBlob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(outBlob) })
    } catch {
      setError('Incorrect password or unsupported encryption.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose locked PDF'}
        hint={file ? file.name : 'or drag and drop a password-protected PDF'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="password"
            aria-label="PDF password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setOutUrl('') }}
            placeholder="Enter current PDF password"
            className={`${CONTROL} w-56`}
          />
          <button type="button" onClick={() => void unlock()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Unlocking...' : 'Unlock PDF'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Unlocked PDF ready</span>
          <a href={outUrl} download={file.name.replace(/\.pdf$/i, '-unlocked.pdf')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download unlocked PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------- PDF to Images -- */

export function PdfToImagesTool() {
  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg')
  const [scale, setScale] = useState(2)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [outName, setOutName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const convert = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const pdfjsLib = await import('pdfjs-dist')
      const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default

      const data = new Uint8Array(await file.arrayBuffer())
      const loadingTask = pdfjsLib.getDocument({ data })
      const pdf = await loadingTask.promise
      const ext = format === 'image/png' ? 'png' : 'jpg'
      const baseName = file.name.replace(/\.pdf$/i, '')

      try {
        const entries: { name: string; data: Uint8Array }[] = []
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i)
          const vp = page.getViewport({ scale })
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(vp.width))
          canvas.height = Math.max(1, Math.round(vp.height))
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('Canvas unavailable')
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise
          const blob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode failed'))), format, 0.92),
          )
          entries.push({
            name: `${baseName}-page-${String(i).padStart(3, '0')}.${ext}`,
            data: new Uint8Array(await blob.arrayBuffer()),
          })
        }

        const finalBlob =
          entries.length === 1
            ? new Blob([entries[0].data.buffer as ArrayBuffer], { type: format })
            : await writeZip(entries)
        setOutName(entries.length === 1 ? entries[0].name : `${baseName}-pages.zip`)
        setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(finalBlob) })
      } finally {
        await loadingTask.destroy()
      }
    } catch {
      setError('Could not render PDF pages to images.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? file.name : 'or drag and drop a PDF here'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Image format" value={format} onChange={(e) => { setFormat(e.target.value as 'image/jpeg' | 'image/png'); setOutUrl('') }} className={CONTROL}>
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
          </select>
          <select aria-label="Resolution scale" value={scale} onChange={(e) => { setScale(Number(e.target.value)); setOutUrl('') }} className={CONTROL}>
            <option value={1.5}>1.5x (Standard)</option>
            <option value={2}>2x (Crisp)</option>
            <option value={3}>3x (Print)</option>
          </select>
          <button type="button" onClick={() => void convert()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Rendering...' : 'Convert to images'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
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

/* ---------------------------------------------------------- Images to PDF -- */

export function ImagesToPdfTool() {
  const [files, setFiles] = useState<File[]>([])
  const [pageMode, setPageMode] = useState<'fit' | 'a4' | 'letter'>('fit')
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const buildPdf = async () => {
    if (files.length === 0) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument, PageSizes } = await import('pdf-lib')
      const doc = await PDFDocument.create()

      for (const file of files) {
        let pngBytes: ArrayBuffer
        let w = 0
        let h = 0
        if (file.type === 'image/png' || file.type === 'image/jpeg') {
          const url = URL.createObjectURL(file)
          const img = new Image()
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); img.src = url })
          URL.revokeObjectURL(url)
          w = img.naturalWidth
          h = img.naturalHeight
          const buf = await file.arrayBuffer()
          const embedded = file.type === 'image/png' ? await doc.embedPng(buf) : await doc.embedJpg(buf)
          const size: [number, number] = pageMode === 'a4' ? PageSizes.A4 : pageMode === 'letter' ? PageSizes.Letter : [w, h]
          const page = doc.addPage(size)
          const scale = Math.min(size[0] / w, size[1] / h)
          const dw = w * scale
          const dh = h * scale
          page.drawImage(embedded, { x: (size[0] - dw) / 2, y: (size[1] - dh) / 2, width: dw, height: dh })
        } else {
          const url = URL.createObjectURL(file)
          const img = new Image()
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); img.src = url })
          URL.revokeObjectURL(url)
          w = img.naturalWidth
          h = img.naturalHeight
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          canvas.getContext('2d')?.drawImage(img, 0, 0)
          const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej()), 'image/png'))
          pngBytes = await blob.arrayBuffer()
          const embedded = await doc.embedPng(pngBytes)
          const size: [number, number] = pageMode === 'a4' ? PageSizes.A4 : pageMode === 'letter' ? PageSizes.Letter : [w, h]
          const page = doc.addPage(size)
          const scale = Math.min(size[0] / w, size[1] / h)
          const dw = w * scale
          const dh = h * scale
          page.drawImage(embedded, { x: (size[0] - dw) / 2, y: (size[1] - dh) / 2, width: dw, height: dh })
        }
      }

      const bytes = await doc.save()
      const outBlob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(outBlob) })
    } catch {
      setError('Could not convert one or more images to PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        disabled={busy}
        compact={files.length > 0}
        label="Add images"
        hint="PNG, JPG, WebP — drop one or multiple images"
        onFiles={(list) => { setFiles((prev) => [...prev, ...Array.from(list)]); setOutUrl(''); setError('') }}
      />
      {files.length > 0 && (
        <>
          <ul className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950">
            {files.map((f, idx) => (
              <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                <span className="truncate text-neutral-200">{idx + 1}. {f.name}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setFiles((p) => { const n = [...p]; if (idx > 0) [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; return n })} disabled={idx === 0} className="rounded p-1 text-neutral-400 hover:text-white disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
                  <button type="button" onClick={() => setFiles((p) => { const n = [...p]; if (idx < n.length - 1) [n[idx], n[idx + 1]] = [n[idx + 1], n[idx]]; return n })} disabled={idx === files.length - 1} className="rounded p-1 text-neutral-400 hover:text-white disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
                  <button type="button" onClick={() => { setFiles((p) => p.filter((_, i) => i !== idx)); setOutUrl('') }} className="rounded p-1 text-neutral-400 hover:text-rose-400" aria-label="Remove"><Trash2 className="size-3.5" /></button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <select aria-label="Page size" value={pageMode} onChange={(e) => { setPageMode(e.target.value as 'fit' | 'a4' | 'letter'); setOutUrl('') }} className={CONTROL}>
              <option value="fit">Fit page to image</option>
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
            </select>
            <button type="button" onClick={() => void buildPdf()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
              <span>{busy ? 'Creating PDF...' : 'Create PDF'}</span>
            </button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">PDF ready ({files.length} {files.length === 1 ? 'image' : 'images'})</span>
          <a href={outUrl} download="images.pdf" className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download images.pdf</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- Crop PDF -- */

export function CropPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [margins, setMargins] = useState({ top: 36, right: 36, bottom: 36, left: 36 })
  const [shipping4x6, setShipping4x6] = useState(false)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const crop = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.load(await file.arrayBuffer())
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize()
        if (shipping4x6) {
          const targetW = Math.min(width, 288)
          const targetH = Math.min(height, 432)
          page.setCropBox(0, Math.max(0, height - targetH), targetW, targetH)
        } else {
          const x = Math.min(width - 16, Math.max(0, margins.left))
          const y = Math.min(height - 16, Math.max(0, margins.bottom))
          const w = Math.max(16, width - x - Math.max(0, margins.right))
          const h = Math.max(16, height - y - Math.max(0, margins.top))
          page.setCropBox(x, y, w, h)
        }
      }
      const bytes = await doc.save({ useObjectStreams: true })
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch {
      setError('Could not crop this PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop a PDF to trim margins or crop 4x6 shipping labels'}
        onFiles={(list) => { const f = list[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { setShipping4x6((v) => !v); setOutUrl('') }}
              className={`rounded-full border px-3 py-1 text-xs ${shipping4x6 ? 'border-neutral-600 bg-neutral-800 text-neutral-100' : 'border-neutral-800 text-neutral-400 hover:border-neutral-700'}`}
            >
              4×6 Shipping Label (top-left)
            </button>
            {!shipping4x6 && (['top', 'right', 'bottom', 'left'] as const).map((side) => (
              <label key={side} className="flex items-center gap-1.5 text-xs text-neutral-400">
                <span className="capitalize">{side} (pt)</span>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={margins[side]}
                  onChange={(e) => { setMargins((m) => ({ ...m, [side]: Math.max(0, Number(e.target.value)) })); setOutUrl('') }}
                  className={`${CONTROL} w-16`}
                />
              </label>
            ))}
            <button type="button" onClick={() => void crop()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
              <span>{busy ? 'Cropping...' : 'Crop PDF'}</span>
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Cropped PDF ready</span>
          <a href={outUrl} download={file.name.replace(/\.pdf$/i, '-cropped.pdf')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download cropped PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------- Flatten PDF -- */

export function FlattenPdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [rasterize, setRasterize] = useState(true)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const flatten = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      if (!rasterize) {
        const doc = await PDFDocument.load(await file.arrayBuffer())
        try { doc.getForm().flatten() } catch { /* No form fields */ }
        const bytes = await doc.save({ useObjectStreams: true })
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
        setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
      } else {
        const pdfjsLib = await import('pdfjs-dist')
        const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
        const src = await loadingTask.promise
        const out = await PDFDocument.create()
        try {
          for (let i = 1; i <= src.numPages; i++) {
            const p = await src.getPage(i)
            const base = p.getViewport({ scale: 1 })
            const vp = p.getViewport({ scale: 1.8 })
            const canvas = document.createElement('canvas')
            canvas.width = Math.max(1, Math.round(vp.width))
            canvas.height = Math.max(1, Math.round(vp.height))
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('Canvas unavailable')
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            await p.render({ canvas, canvasContext: ctx, viewport: vp }).promise
            const blob = await new Promise<Blob>((resolve, reject) =>
              canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode failed'))), 'image/jpeg', 0.9),
            )
            const jpg = await out.embedJpg(await blob.arrayBuffer())
            const page = out.addPage([base.width, base.height])
            page.drawImage(jpg, { x: 0, y: 0, width: base.width, height: base.height })
          }
        } finally {
          await loadingTask.destroy()
        }
        const bytes = await out.save({ useObjectStreams: true })
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
        setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
      }
    } catch {
      setError('Could not flatten this PDF. Ensure it is not password-protected.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="application/pdf,.pdf"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change PDF' : 'Choose PDF'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop a fillable or signed PDF'}
        onFiles={(list) => { const f = list[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            <input type="checkbox" checked={rasterize} onChange={(e) => { setRasterize(e.target.checked); setOutUrl('') }} className="accent-brand-accent" />
            <span>Lock everything as flat non-editable pages (recommended for signatures)</span>
          </label>
          <button type="button" onClick={() => void flatten()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Flattening...' : 'Flatten PDF'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Flattened PDF ready</span>
          <a href={outUrl} download={file.name.replace(/\.pdf$/i, '-flattened.pdf')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download flattened PDF</span>
          </a>
        </div>
      )}
    </div>
  )
}
