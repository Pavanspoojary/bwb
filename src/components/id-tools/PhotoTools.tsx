import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { buildJpegPdf, canvasToBlob, compressCanvasToTargetKb, loadImage } from '../../lib/id-tools/image-engine'
import { formatBytes } from '../../lib/converters/images'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'

const PASSPORT_PRESETS = [
  { id: 'in-eu', label: 'India / UK / Schengen (35x45 mm · 413x531 px)', w: 413, h: 531 },
  { id: 'us', label: 'US Visa / Passport (2x2 in · 600x600 px)', w: 600, h: 600 },
  { id: 'jp', label: 'Japan / China (33x48 mm · 390x567 px)', w: 390, h: 567 },
  { id: 'custom', label: 'Custom dimensions (px)', w: 413, h: 531 },
]

export function PassportPhotoMaker() {
  const inputRef = useRef<HTMLInputElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [preset, setPreset] = useState('in-eu')
  const [customW, setCustomW] = useState(413)
  const [customH, setCustomH] = useState(531)
  const [zoom, setZoom] = useState(1)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [bg, setBg] = useState('#ffffff')
  const [targetKb, setTargetKb] = useState('100')
  const [showGuide, setShowGuide] = useState(true)
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [outputSize, setOutputSize] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activePreset = PASSPORT_PRESETS.find((p) => p.id === preset) ?? PASSPORT_PRESETS[0]
  const outW = preset === 'custom' ? Math.max(50, Math.min(2400, customW)) : activePreset.w
  const outH = preset === 'custom' ? Math.max(50, Math.min(2400, customH)) : activePreset.h

  const renderToCanvas = useCallback(
    (canvas: HTMLCanvasElement, withGuide: boolean) => {
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, outW, outH)

      if (img) {
        const baseScale = Math.max(outW / img.naturalWidth, outH / img.naturalHeight) * zoom
        const drawW = img.naturalWidth * baseScale
        const drawH = img.naturalHeight * baseScale
        const x = (outW - drawW) / 2 + (offsetX / 100) * outW
        const y = (outH - drawH) / 2 + (offsetY / 100) * outH
        ctx.drawImage(img, x, y, drawW, drawH)
      }

      if (withGuide) {
        ctx.strokeStyle = 'rgba(215, 245, 27, 0.7)'
        ctx.lineWidth = Math.max(1.5, outW / 240)
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.ellipse(outW / 2, outH * 0.42, outW * 0.25, outH * 0.27, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }
    },
    [bg, img, offsetX, offsetY, outH, outW, zoom]
  )

  useEffect(() => {
    if (previewRef.current) renderToCanvas(previewRef.current, showGuide)
  }, [renderToCanvas, showGuide])

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl)
    }
  }, [outputUrl])

  const handleFile = async (file: File) => {
    setError(null)
    try {
      const loaded = await loadImage(file)
      setImg(loaded)
      setZoom(1)
      setOffsetX(0)
      setOffsetY(0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load image.')
    }
  }

  const exportPhoto = async () => {
    if (!img) return
    const offscreen = document.createElement('canvas')
    renderToCanvas(offscreen, false)
    const kb = Number(targetKb)
    const res =
      kb > 0
        ? await compressCanvasToTargetKb(offscreen, kb, 'image/jpeg')
        : { blob: await canvasToBlob(offscreen, 'image/jpeg', 0.94) }
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setOutputUrl(URL.createObjectURL(res.blob))
    setOutputSize(res.blob.size)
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
          if (f) void handleFile(f)
          e.target.value = ''
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Standard</span>
          <select value={preset} onChange={(e) => setPreset(e.target.value)} className={CONTROL}>
            {PASSPORT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Max file size (KB, optional)</span>
          <input
            type="number"
            min={5}
            max={2000}
            value={targetKb}
            placeholder="No cap"
            onChange={(e) => setTargetKb(e.target.value)}
            className={`${CONTROL} font-mono`}
          />
        </label>

        <div className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Background fill</span>
          <div className="flex items-center gap-2">
            {['#ffffff', '#f3f4f6', '#dbeafe'].map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Background ${c}`}
                onClick={() => setBg(c)}
                className={`h-8 w-8 rounded-md border ${bg === c ? 'border-brand-accent ring-1 ring-brand-signal' : 'border-neutral-700'}`}
                style={{ backgroundColor: c }}
              />
            ))}
            <button type="button" onClick={() => inputRef.current?.click()} className={`${PRIMARY_BTN} ml-auto`}>
              <Upload className="size-3.5" aria-hidden="true" />
              <span>{img ? 'Change' : 'Upload Photo'}</span>
            </button>
          </div>
        </div>
      </div>

      {preset === 'custom' && (
        <div className="flex gap-3">
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            <span>Width (px)</span>
            <input type="number" value={customW} onChange={(e) => setCustomW(Number(e.target.value) || 413)} className={`${CONTROL} w-28 font-mono`} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            <span>Height (px)</span>
            <input type="number" value={customH} onChange={(e) => setCustomH(Number(e.target.value) || 531)} className={`${CONTROL} w-28 font-mono`} />
          </label>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[auto_1fr] items-start">
        <div className="flex flex-col items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <canvas ref={previewRef} className="max-h-64 max-w-full rounded border border-neutral-800 object-contain" />
          <span className="font-mono text-[11px] text-neutral-400">
            Output: {outW} x {outH} px
          </span>
        </div>

        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            <span className="flex justify-between"><span>Zoom</span><span className="font-mono text-neutral-200">{zoom.toFixed(2)}x</span></span>
            <input type="range" min={0.6} max={2.5} step={0.02} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="accent-brand-accent" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            <span className="flex justify-between"><span>Horizontal</span><span className="font-mono text-neutral-200">{offsetX}%</span></span>
            <input type="range" min={-50} max={50} value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} className="accent-brand-accent" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            <span className="flex justify-between"><span>Vertical</span><span className="font-mono text-neutral-200">{offsetY}%</span></span>
            <input type="range" min={-50} max={50} value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="accent-brand-accent" />
          </label>
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            <input type="checkbox" checked={showGuide} onChange={(e) => setShowGuide(e.target.checked)} className="accent-brand-accent" />
            <span>Show head alignment guide (preview only)</span>
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="button" disabled={!img} onClick={() => void exportPhoto()} className={PRIMARY_BTN}>
              Generate Passport Photo
            </button>
            {outputUrl && (
              <a
                href={outputUrl}
                download={`passport-${outW}x${outH}.jpg`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-brand-signal hover:bg-neutral-800"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>Download JPG ({outputSize ? formatBytes(outputSize) : ''})</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const SIG_PRESETS = [
  { id: 'upsc', label: 'UPSC / SSC (140x60 px · 20 KB)', w: 140, h: 60, kb: 20 },
  { id: 'gate', label: 'GATE / JEE (200x80 px · 50 KB)', w: 200, h: 80, kb: 50 },
  { id: 'passport', label: 'Passport / Visa (300x100 px · 50 KB)', w: 300, h: 100, kb: 50 },
  { id: 'custom', label: 'Custom', w: 300, h: 100, kb: 50 },
]

export function SignatureResizer() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [preset, setPreset] = useState('upsc')
  const [width, setWidth] = useState(140)
  const [height, setHeight] = useState(60)
  const [targetKb, setTargetKb] = useState(20)
  const [cleanPaper, setCleanPaper] = useState(true)
  const [threshold, setThreshold] = useState(175)
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [outputSize, setOutputSize] = useState<number | null>(null)

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl)
    }
  }, [outputUrl])

  const applyPreset = (id: string) => {
    setPreset(id)
    const found = SIG_PRESETS.find((p) => p.id === id)
    if (found && id !== 'custom') {
      setWidth(found.w)
      setHeight(found.h)
      setTargetKb(found.kb)
    }
  }

  const processSignature = async (sourceImg = img) => {
    if (!sourceImg) return
    const w = Math.max(40, Math.min(2000, width))
    const h = Math.max(20, Math.min(1000, height))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    const scale = Math.min(w / sourceImg.naturalWidth, h / sourceImg.naturalHeight) * 0.92
    const dw = sourceImg.naturalWidth * scale
    const dh = sourceImg.naturalHeight * scale
    ctx.drawImage(sourceImg, (w - dw) / 2, (h - dh) / 2, dw, dh)

    if (cleanPaper) {
      const frame = ctx.getImageData(0, 0, w, h)
      const d = frame.data
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
        if (lum > threshold) {
          d[i] = 255
          d[i + 1] = 255
          d[i + 2] = 255
        }
      }
      ctx.putImageData(frame, 0, 0)
    }

    const res = await compressCanvasToTargetKb(canvas, targetKb, 'image/jpeg')
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setOutputUrl(URL.createObjectURL(res.blob))
    setOutputSize(res.blob.size)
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
          if (f) {
            void loadImage(f).then((loaded) => {
              setImg(loaded)
              void processSignature(loaded)
            })
          }
          e.target.value = ''
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs text-neutral-400 sm:col-span-2">
          <span>Exam / Portal preset</span>
          <select value={preset} onChange={(e) => applyPreset(e.target.value)} className={CONTROL}>
            {SIG_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Width x Height (px)</span>
          <div className="flex gap-1.5">
            <input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value) || 140)} className={`${CONTROL} w-full font-mono`} />
            <input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value) || 60)} className={`${CONTROL} w-full font-mono`} />
          </div>
        </label>
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Max KB</span>
          <input type="number" min={5} max={500} value={targetKb} onChange={(e) => setTargetKb(Number(e.target.value) || 20)} className={`${CONTROL} font-mono`} />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-3.5">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            <input type="checkbox" checked={cleanPaper} onChange={(e) => setCleanPaper(e.target.checked)} className="accent-brand-accent" />
            <span>Whiten paper background</span>
          </label>
          {cleanPaper && (
            <label className="flex items-center gap-2 text-xs text-neutral-400">
              <span>Threshold ({threshold})</span>
              <input type="range" min={100} max={235} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="accent-brand-accent" />
            </label>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
            <Upload className="size-3.5" aria-hidden="true" />
            <span>{img ? 'Replace Signature' : 'Upload Signature'}</span>
          </button>
          {img && (
            <button type="button" onClick={() => void processSignature()} className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-800">
              Apply
            </button>
          )}
        </div>
      </div>

      {outputUrl && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <img src={outputUrl} alt="Resized signature" className="max-h-24 rounded border border-neutral-700 bg-white p-1" />
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-neutral-400">
              {width}x{height} px · {outputSize ? formatBytes(outputSize) : ''}
            </span>
            <a href={outputUrl} download={`signature-${width}x${height}.jpg`} className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download JPG</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

export function PhotoSignatureJoiner() {
  const photoRef = useRef<HTMLInputElement>(null)
  const sigRef = useRef<HTMLInputElement>(null)
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null)
  const [sig, setSig] = useState<HTMLImageElement | null>(null)
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical')
  const [targetKb, setTargetKb] = useState(100)
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [outputSize, setOutputSize] = useState<number | null>(null)

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl)
    }
  }, [outputUrl])

  const joinImages = async () => {
    if (!photo || !sig) return
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (layout === 'vertical') {
      const w = 420
      const photoH = Math.round((photo.naturalHeight / photo.naturalWidth) * (w - 24))
      const sigH = Math.round((sig.naturalHeight / sig.naturalWidth) * (w - 24))
      canvas.width = w
      canvas.height = photoH + sigH + 42
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(photo, 12, 12, w - 24, photoH)
      ctx.strokeStyle = '#d4d4d8'
      ctx.beginPath()
      ctx.moveTo(12, photoH + 20)
      ctx.lineTo(w - 12, photoH + 20)
      ctx.stroke()
      ctx.drawImage(sig, 12, photoH + 28, w - 24, sigH)
    } else {
      const h = 360
      const photoW = Math.round((photo.naturalWidth / photo.naturalHeight) * (h - 24))
      const sigW = Math.max(220, Math.round((sig.naturalWidth / sig.naturalHeight) * 120))
      canvas.width = photoW + sigW + 36
      canvas.height = h
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(photo, 12, 12, photoW, h - 24)
      const sigH = Math.round((sig.naturalHeight / sig.naturalWidth) * sigW)
      ctx.drawImage(sig, photoW + 24, (h - sigH) / 2, sigW, sigH)
    }

    const res = await compressCanvasToTargetKb(canvas, targetKb, 'image/jpeg')
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setOutputUrl(URL.createObjectURL(res.blob))
    setOutputSize(res.blob.size)
  }

  return (
    <div className="space-y-4">
      <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadImage(f).then(setPhoto); e.target.value = '' }} />
      <input ref={sigRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadImage(f).then(setSig); e.target.value = '' }} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => photoRef.current?.click()} className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-5 text-xs hover:border-brand-accent/60">
          <Upload className="mb-2 size-4 text-brand-signal" aria-hidden="true" />
          <span className="font-semibold text-neutral-100">{photo ? `Photo loaded (${photo.naturalWidth}x${photo.naturalHeight})` : '1. Upload Photo'}</span>
        </button>
        <button type="button" onClick={() => sigRef.current?.click()} className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-5 text-xs hover:border-brand-accent/60">
          <Upload className="mb-2 size-4 text-brand-signal" aria-hidden="true" />
          <span className="font-semibold text-neutral-100">{sig ? `Signature loaded (${sig.naturalWidth}x${sig.naturalHeight})` : '2. Upload Signature'}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select aria-label="Join layout" value={layout} onChange={(e) => setLayout(e.target.value as 'vertical' | 'horizontal')} className={CONTROL}>
            <option value="vertical">Stacked (Photo on top)</option>
            <option value="horizontal">Side by side</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Max KB</span>
            <input type="number" min={10} max={1000} value={targetKb} onChange={(e) => setTargetKb(Number(e.target.value) || 100)} className={`${CONTROL} w-20 font-mono`} />
          </label>
        </div>

        <button type="button" disabled={!photo || !sig} onClick={() => void joinImages()} className={PRIMARY_BTN}>
          Combine Photo & Signature
        </button>
      </div>

      {outputUrl && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <img src={outputUrl} alt="Combined photo and signature" className="max-h-56 rounded border border-neutral-700 bg-white" />
          <a href={outputUrl} download="photo-signature-joined.jpg" className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download JPG ({outputSize ? formatBytes(outputSize) : ''})</span>
          </a>
        </div>
      )}
    </div>
  )
}

const PAPERS = [
  { id: '4x6', label: '4x6 in (10x15 cm · 1200x1800 px)', wPx: 1800, hPx: 1200, wPt: 432, hPt: 288 },
  { id: 'a4', label: 'A4 (210x297 mm · 2480x3508 px)', wPx: 2480, hPx: 3508, wPt: 595.28, hPt: 841.89 },
  { id: 'letter', label: 'US Letter (8.5x11 in · 2550x3300 px)', wPx: 2550, hPx: 3300, wPt: 612, hPt: 792 },
]

export function PrintSheetGenerator() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [paperId, setPaperId] = useState('4x6')
  const [photoSize, setPhotoSize] = useState<'35x45' | '2x2'>('35x45')
  const [sheetUrl, setSheetUrl] = useState<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [count, setCount] = useState(0)

  useEffect(() => {
    return () => {
      if (sheetUrl) URL.revokeObjectURL(sheetUrl)
      if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    }
  }, [pdfUrl, sheetUrl])

  const generateSheet = async (sourceImg = img) => {
    if (!sourceImg) return
    const paper = PAPERS.find((p) => p.id === paperId) ?? PAPERS[0]
    const pw = photoSize === '35x45' ? 413 : 600
    const ph = photoSize === '35x45' ? 531 : 600
    const gap = 24
    const margin = 48

    const cols = Math.max(1, Math.floor((paper.wPx - margin * 2 + gap) / (pw + gap)))
    const rows = Math.max(1, Math.floor((paper.hPx - margin * 2 + gap) / (ph + gap)))

    const canvas = document.createElement('canvas')
    canvas.width = paper.wPx
    canvas.height = paper.hPx
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, paper.wPx, paper.hPx)

    const gridW = cols * pw + (cols - 1) * gap
    const gridH = rows * ph + (rows - 1) * gap
    const startX = Math.round((paper.wPx - gridW) / 2)
    const startY = Math.round((paper.hPx - gridH) / 2)

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (pw + gap)
        const y = startY + r * (ph + gap)
        ctx.drawImage(sourceImg, x, y, pw, ph)
        ctx.strokeStyle = '#d4d4d8'
        ctx.lineWidth = 2
        ctx.strokeRect(x, y, pw, ph)
      }
    }

    const pngBlob = await canvasToBlob(canvas, 'image/png')
    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.94)
    const pdfBlob = buildJpegPdf([
      {
        jpegBytes: new Uint8Array(await jpgBlob.arrayBuffer()),
        widthPx: paper.wPx,
        heightPx: paper.hPx,
        pageWidthPt: paper.wPt,
        pageHeightPt: paper.hPt,
      },
    ])

    if (sheetUrl) URL.revokeObjectURL(sheetUrl)
    if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    setSheetUrl(URL.createObjectURL(pngBlob))
    setPdfUrl(URL.createObjectURL(pdfBlob))
    setCount(cols * rows)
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
          if (f) {
            void loadImage(f).then((loaded) => {
              setImg(loaded)
              void generateSheet(loaded)
            })
          }
          e.target.value = ''
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Paper size (300 DPI)</span>
          <select value={paperId} onChange={(e) => setPaperId(e.target.value)} className={CONTROL}>
            {PAPERS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          <span>Photo size</span>
          <select value={photoSize} onChange={(e) => setPhotoSize(e.target.value as '35x45' | '2x2')} className={CONTROL}>
            <option value="35x45">35x45 mm (India / UK / EU)</option>
            <option value="2x2">2x2 in (US)</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
            <Upload className="size-3.5" aria-hidden="true" />
            <span>{img ? 'Change Photo' : 'Upload Photo'}</span>
          </button>
          {img && (
            <button type="button" onClick={() => void generateSheet()} className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-800">
              Rebuild
            </button>
          )}
        </div>
      </div>

      {sheetUrl && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-neutral-300">{count} copies arranged at 300 DPI</span>
            <div className="flex flex-wrap gap-2">
              <a href={sheetUrl} download={`passport-sheet-${paperId}.png`} className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800">
                <Download className="size-3.5 text-brand-signal" aria-hidden="true" />
                <span>Download PNG</span>
              </a>
              {pdfUrl && (
                <a href={pdfUrl} download={`passport-sheet-${paperId}.pdf`} className={PRIMARY_BTN}>
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>Download Print PDF</span>
                </a>
              )}
            </div>
          </div>
          <img src={sheetUrl} alt="Passport photo print sheet" className="max-h-72 w-full rounded border border-neutral-800 bg-white object-contain" />
        </div>
      )}
    </div>
  )
}
