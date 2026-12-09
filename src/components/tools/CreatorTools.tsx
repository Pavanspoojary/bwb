import { useEffect, useRef, useState } from 'react'
import { CircleDot, Download, Plus, Square, Trash2 } from 'lucide-react'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

/* ------------------------------------------------------- Screen Recorder -- */

export function ScreenRecorderTool() {
  const [recording, setRecording] = useState(false)
  const [includeMic, setIncludeMic] = useState(false)
  const [videoUrl, setVideoUrl] = useState('')
  const [error, setError] = useState('')
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamsRef = useRef<MediaStream[]>([])

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl) }, [videoUrl])

  const stopAll = () => {
    recorderRef.current?.stop()
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()))
    streamsRef.current = []
    setRecording(false)
  }

  const start = async () => {
    setError('')
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
      const tracks = [...display.getTracks()]
      const activeStreams = [display]

      if (includeMic) {
        try {
          const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
          activeStreams.push(mic)
          tracks.push(...mic.getAudioTracks())
        } catch {
          // Continue with screen-only if mic denied
        }
      }

      streamsRef.current = activeStreams
      const combined = new MediaStream(tracks)
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm'
      const recorder = new MediaRecorder(combined, { mimeType: mime })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' })
        setVideoUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
        setRecording(false)
      }
      display.getVideoTracks()[0].onended = () => stopAll()
      recorderRef.current = recorder
      recorder.start(250)
      setRecording(true)
    } catch {
      setError('Screen capture was cancelled or is unsupported in this browser.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button type="button" onClick={() => void start()} className={PRIMARY_BTN}>
            <CircleDot className="size-3.5" aria-hidden="true" />
            <span>Start screen recording</span>
          </button>
        ) : (
          <button type="button" onClick={stopAll} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500">
            <Square className="size-3.5" aria-hidden="true" />
            <span>Stop recording</span>
          </button>
        )}
        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-neutral-300">
          <input type="checkbox" checked={includeMic} disabled={recording} onChange={(e) => setIncludeMic(e.target.checked)} className="accent-brand-accent" />
          <span>Include microphone</span>
        </label>
      </div>

      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}

      {videoUrl && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <video src={videoUrl} controls className="max-h-72 w-full rounded-lg border border-neutral-800 bg-black" />
          <div className="flex justify-end">
            <a href={videoUrl} download="screen-recording.webm" className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download recording.webm</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------- Invoice Generator -- */

interface InvoiceItem {
  desc: string
  qty: number
  price: number
}

export function InvoiceGeneratorTool() {
  const [from, setFrom] = useState('Studio North')
  const [to, setTo] = useState('Acme Corp')
  const [invNum, setInvNum] = useState('INV-1042')
  const [currency, setCurrency] = useState('$')
  const [taxPct, setTaxPct] = useState(0)
  const [rows, setRows] = useState<InvoiceItem[]>([
    { desc: 'Design & frontend build', qty: 1, price: 1200 },
    { desc: 'SEO & performance audit', qty: 2, price: 250 },
  ])
  const [pdfUrl, setPdfUrl] = useState('')

  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl) }, [pdfUrl])

  const subtotal = rows.reduce((s, r) => s + r.qty * r.price, 0)
  const total = subtotal * (1 + taxPct / 100)

  const buildPdf = async () => {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
    const doc = await PDFDocument.create()
    const page = doc.addPage([595, 842])
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const bold = await doc.embedFont(StandardFonts.HelveticaBold)

    let y = 780
    page.drawText('INVOICE', { x: 50, y, size: 24, font: bold, color: rgb(0.11, 0.11, 0.11) })
    page.drawText(invNum, { x: 450, y: y + 4, size: 12, font: bold, color: rgb(0.3, 0.3, 0.3) })
    y -= 36
    page.drawText(`From: ${from}`, { x: 50, y, size: 11, font })
    page.drawText(`Bill to: ${to}`, { x: 320, y, size: 11, font })
    y -= 36
    page.drawText('Description', { x: 50, y, size: 10, font: bold })
    page.drawText('Qty', { x: 360, y, size: 10, font: bold })
    page.drawText('Amount', { x: 470, y, size: 10, font: bold })
    y -= 14

    for (const r of rows) {
      page.drawText(r.desc.slice(0, 48), { x: 50, y, size: 10, font })
      page.drawText(String(r.qty), { x: 360, y, size: 10, font })
      page.drawText(`${currency}${(r.qty * r.price).toFixed(2)}`, { x: 470, y, size: 10, font })
      y -= 20
    }

    y -= 16
    page.drawText(`Subtotal: ${currency}${subtotal.toFixed(2)}`, { x: 400, y, size: 10, font })
    y -= 18
    if (taxPct > 0) {
      page.drawText(`Tax (${taxPct}%): ${currency}${(subtotal * (taxPct / 100)).toFixed(2)}`, { x: 400, y, size: 10, font })
      y -= 18
    }
    page.drawText(`Total: ${currency}${total.toFixed(2)}`, { x: 400, y, size: 13, font: bold })

    const bytes = await doc.save()
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
    setPdfUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="grid gap-1 text-xs text-neutral-400"><span>From</span><input value={from} onChange={(e) => setFrom(e.target.value)} className={CONTROL} /></label>
        <label className="grid gap-1 text-xs text-neutral-400"><span>Bill to</span><input value={to} onChange={(e) => setTo(e.target.value)} className={CONTROL} /></label>
        <label className="grid gap-1 text-xs text-neutral-400"><span>Invoice #</span><input value={invNum} onChange={(e) => setInvNum(e.target.value)} className={CONTROL} /></label>
        <label className="grid gap-1 text-xs text-neutral-400"><span>Tax % / Currency</span>
          <div className="flex gap-1.5">
            <input value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${CONTROL} w-14`} />
            <input type="number" min="0" max="50" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className={`${CONTROL} w-full`} />
          </div>
        </label>
      </div>

      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_70px_90px_auto] gap-2">
            <input value={r.desc} onChange={(e) => setRows((p) => p.map((x, idx) => (idx === i ? { ...x, desc: e.target.value } : x)))} placeholder="Item" className={CONTROL} />
            <input type="number" min="1" value={r.qty} onChange={(e) => setRows((p) => p.map((x, idx) => (idx === i ? { ...x, qty: Number(e.target.value) } : x)))} className={CONTROL} />
            <input type="number" min="0" value={r.price} onChange={(e) => setRows((p) => p.map((x, idx) => (idx === i ? { ...x, price: Number(e.target.value) } : x)))} className={CONTROL} />
            <button type="button" aria-label="Remove line" onClick={() => setRows((p) => p.filter((_, idx) => idx !== i))} className="rounded p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"><Trash2 className="size-3.5" /></button>
          </div>
        ))}
        <button type="button" onClick={() => setRows((p) => [...p, { desc: 'New item', qty: 1, price: 100 }])} className={SECONDARY_BTN}>
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add line item</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        <span className="text-sm font-semibold text-neutral-100">Total: {currency}{total.toFixed(2)}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void buildPdf()} className={PRIMARY_BTN}>
            <span>Generate PDF</span>
          </button>
          {pdfUrl && (
            <a href={pdfUrl} download={`${invNum.toLowerCase()}.pdf`} className={SECONDARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
