import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Download, ImagePlus, LockKeyhole } from 'lucide-react'
import type { TraceOptions, VectorFormat } from '../lib/converters/vector-trace'
import type { VectorRequest } from '../lib/converters/vector.worker'
import type { Page } from '../lib/seo/pages'
import { BatchDropCallout } from './FileDropzone'

const PRESETS = {
  General: { mode: 'color', colors: 8, curve: 1, detail: 8, threshold: 128 },
  Logo: { mode: 'color', colors: 4, curve: 0.7, detail: 12, threshold: 128 },
  Sketch: { mode: 'mono', colors: 2, curve: 1, detail: 6, threshold: 185 },
  Signature: { mode: 'mono', colors: 2, curve: 0.8, detail: 16, threshold: 155 },
} satisfies Record<string, TraceOptions>
type Preset = keyof typeof PRESETS

const FORMATS = { svg: 'SVG', pdf: 'Vector PDF', dxf: 'DXF' }
const MAX_FILES = 20
const fieldClass = 'mt-2 w-full rounded-lg border border-neutral-700 bg-converter-ground px-3 py-2 text-sm text-neutral-100'
const buttonClass = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold'

type Result = { name: string; error: string } | {
  name: string
  filename: string
  output: Blob
  downloadUrl: string
  previewUrl: string
}

async function readPixels(file: File): Promise<ImageData> {
  if (file.size > 25 * 1024 * 1024) throw new Error('This file exceeds 25 MB.')
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte)
  const jpg = header[0] === 255 && header[1] === 216 && header[2] === 255
  if (!png && !jpg) throw new Error('Choose a PNG or JPEG image.')

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Could not open this image.')
  }
  try {
    if (bitmap.width * bitmap.height > 80_000_000) throw new Error('This image exceeds 80 megapixels.')
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image processing is unavailable in this browser.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return context.getImageData(0, 0, canvas.width, canvas.height)
  } finally {
    bitmap.close()
  }
}

type TraceResponse = { output: Blob; preview: Blob } | { error: string }

function runTrace(request: VectorRequest, signal: AbortSignal) {
  signal.throwIfAborted()
  const worker = new Worker(new URL('../lib/converters/vector.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<TraceResponse>((resolve, reject) => {
    function finish(result: TraceResponse) {
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
      worker.terminate()
      resolve(result)
    }
    function abort() {
      finish({ error: 'Tracing cancelled.' })
    }
    const timeout = window.setTimeout(() => finish({ error: 'Tracing timed out. Try fewer colors or less detail.' }), 40_000)
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = (event: MessageEvent<TraceResponse>) => finish(event.data)
    worker.onerror = () => finish({ error: 'The tracing worker could not run.' })
    try {
      worker.postMessage(request, [request.pixels.data.buffer])
    } catch (error) {
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
      worker.terminate()
      reject(error)
    }
  })
}

export function Vectorizer({ page }: { page: Page }) {
  const [files, setFiles] = useState<File[]>([])
  const [preset, setPreset] = useState<Preset>('General')
  const [options, setOptions] = useState<TraceOptions>(PRESETS.General)
  const [format, setFormat] = useState<VectorFormat>('svg')
  const [width, setWidth] = useState('100')
  const [results, setResults] = useState<Result[]>([])
  const [busy, setBusy] = useState(false)
  const [zipping, setZipping] = useState(false)
  const [notice, setNotice] = useState('')
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const batch = useRef<AbortController | null>(null)
  const urls = useRef(new Set<string>())
  const mono = format === 'dxf' || options.mode === 'mono'
  const successful = results.filter((result) => 'output' in result)

  useEffect(() => {
    const currentUrls = urls.current
    return () => {
      batch.current?.abort()
      for (const url of currentUrls) URL.revokeObjectURL(url)
      currentUrls.clear()
    }
  }, [])

  function clearResults() {
    for (const url of urls.current) URL.revokeObjectURL(url)
    urls.current.clear()
    setResults([])
  }

  function chooseFiles(incoming: FileList | null) {
    if (!incoming?.length || batch.current || zipping) return
    clearResults()
    setFiles(Array.from(incoming).slice(0, MAX_FILES))
    setNotice(incoming.length > MAX_FILES ? `Using the first ${MAX_FILES} images.` : '')
  }

  async function traceBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!files.length || batch.current || zipping) return
    const controller = new AbortController()
    batch.current = controller
    clearResults()
    setNotice('')
    setBusy(true)

    const names = new Set<string>()
    for (const file of files) {
      try {
        const pixels = await readPixels(file)
        const result = await runTrace({
          pixels,
          options: { ...options, mode: mono ? 'mono' : 'color' },
          format,
          widthMm: Number(width),
        }, controller.signal)
        if (controller.signal.aborted) return
        if ('error' in result) throw new Error(result.error)

        const stem = file.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^[.-]+/, '') || 'vector'
        let filename = `${stem}.${format}`
        for (let suffix = 2; names.has(filename.toLowerCase()); suffix++) filename = `${stem}-${suffix}.${format}`
        names.add(filename.toLowerCase())
        const downloadUrl = URL.createObjectURL(result.output)
        const previewUrl = result.preview === result.output ? downloadUrl : URL.createObjectURL(result.preview)
        urls.current.add(downloadUrl)
        urls.current.add(previewUrl)
        setResults((previous) => [...previous, { name: file.name, filename, output: result.output, downloadUrl, previewUrl }])
      } catch (error) {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Vector tracing failed.'
        setResults((previous) => [...previous, { name: file.name, error: message }])
      }
    }
    batch.current = null
    setBusy(false)
  }

  async function downloadBatch() {
    setZipping(true)
    setNotice('')
    try {
      const { writeZip } = await import('../lib/converters/zip')
      const entries = await Promise.all(successful.map(async ({ filename, output }) => ({
        name: filename,
        data: new Uint8Array(await output.arrayBuffer()),
      })))
      const zip = await writeZip(entries)
      const url = URL.createObjectURL(zip)
      const link = document.createElement('a')
      link.href = url
      link.download = 'vectors.zip'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
    } catch {
      setNotice('Could not create the ZIP. Individual downloads are still available.')
    } finally {
      setZipping(false)
    }
  }

  return (
    <section className="pb-8 pt-8 sm:pt-12" aria-labelledby="main-heading">
      <header className="mb-7 text-center sm:mb-9">
        <h1 id="main-heading" className="text-[clamp(2.5rem,6.5vw,4.75rem)] font-medium leading-[0.98] tracking-[-0.045em]">{page.h1}</h1>
        <p className="mx-auto mt-4 max-w-lg text-neutral-400">{page.intro[0]}</p>
      </header>

      <form onSubmit={traceBatch} className="rounded-2xl border border-neutral-700 bg-converter-surface p-4 sm:p-6">
        <fieldset disabled={busy || zipping} className="min-w-0 space-y-5 disabled:opacity-75">
          {files.length === 0 && <BatchDropCallout text="Drop up to 20 images at once" />}
          <div
            className={`rounded-xl border border-dashed p-5 text-center sm:p-7 ${dragging ? 'border-brand-accent bg-neutral-800' : 'border-neutral-600 bg-converter-ground'}`}
            onDragOver={(event) => { event.preventDefault(); if (!busy && !zipping) setDragging(true) }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
            onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFiles(event.dataTransfer.files) }}
          >
            <input ref={input} type="file" accept=".png,.jpg,.jpeg,.jpe,.jfif,image/png,image/jpeg" multiple hidden aria-label="PNG or JPG images" onChange={(event) => {
              chooseFiles(event.currentTarget.files)
              event.currentTarget.value = ''
            }} />
            <button type="button" className={`${buttonClass} bg-brand-accent text-brand-ink hover:bg-brand-hover`} onClick={() => input.current?.click()}>
              <ImagePlus size={17} aria-hidden="true" /> {files.length ? 'Replace images' : 'Choose images'}
            </button>
            <p className="mt-3 text-sm text-neutral-400">Drop up to 20 PNG or JPG files. 25 MB per file.</p>
            {files.length === 1 && <p className="mt-3 break-all text-sm font-medium">{files[0].name}</p>}
            {files.length > 1 && (
              <details className="mx-auto mt-3 max-w-sm text-sm">
                <summary className="cursor-pointer break-all font-medium">{files.length} images selected</summary>
                <ul className="mt-2 max-h-28 overflow-auto text-neutral-400">
                  {files.map((file, index) => <li key={index} className="break-all">{file.name}</li>)}
                </ul>
              </details>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <label className="text-sm font-medium">Preset
              <select className={fieldClass} value={preset} onChange={(event) => {
                const next = event.target.value as Preset
                setPreset(next)
                setOptions(PRESETS[next])
              }}>
                {Object.keys(PRESETS).map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Export format
              <select className={fieldClass} value={format} onChange={(event) => setFormat(event.target.value as VectorFormat)}>
                {Object.entries(FORMATS).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
              </select>
            </label>
            {format === 'dxf' ? (
              <label className="col-span-2 text-sm font-medium sm:col-span-1">Image width (mm)
                <input type="number" className={fieldClass} min={1} max={5000} step="any" required value={width} onChange={(event) => setWidth(event.target.value)} />
              </label>
            ) : (
              <label className="col-span-2 text-sm font-medium sm:col-span-1">Trace mode
                <select className={fieldClass} value={options.mode} onChange={(event) => setOptions({ ...options, mode: event.target.value as TraceOptions['mode'] })}>
                  <option value="color">Color</option>
                  <option value="mono">Black &amp; white</option>
                </select>
              </label>
            )}
          </div>
          {format === 'dxf' && <p className="text-sm text-neutral-400">DXF uses closed black-and-white outlines. The width includes image margins. Check scale and outlines in your cutter software.</p>}

          <div className="grid gap-4 border-t border-neutral-700 pt-4 sm:grid-cols-3">
            <label className="text-sm">
              <span className="flex justify-between gap-2">Curve tolerance <span className="text-neutral-400">{options.curve.toFixed(1)}</span></span>
              <input className="mt-2 w-full accent-brand-accent" type="range" min="0.1" max="4" step="0.1" value={options.curve} onChange={(event) => setOptions({ ...options, curve: event.target.valueAsNumber })} />
            </label>
            <label className="text-sm">
              <span className="flex justify-between gap-2">Remove small paths <span className="text-neutral-400">{options.detail}</span></span>
              <input className="mt-2 w-full accent-brand-accent" type="range" min="0" max="50" value={options.detail} onChange={(event) => setOptions({ ...options, detail: event.target.valueAsNumber })} />
            </label>
            {mono ? (
              <label className="text-sm">
                <span className="flex justify-between gap-2">Black threshold <span className="text-neutral-400">{options.threshold}</span></span>
                <input className="mt-2 w-full accent-brand-accent" type="range" min="1" max="255" value={options.threshold} onChange={(event) => setOptions({ ...options, threshold: event.target.valueAsNumber })} />
              </label>
            ) : (
              <label className="text-sm">
                <span className="flex justify-between gap-2">Max colors <span className="text-neutral-400">{options.colors}</span></span>
                <input className="mt-2 w-full accent-brand-accent" type="range" min="2" max="16" value={options.colors} onChange={(event) => setOptions({ ...options, colors: event.target.valueAsNumber })} />
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="submit" disabled={!files.length} className={`${buttonClass} bg-brand-accent text-brand-ink hover:bg-brand-hover disabled:opacity-45`}>
              {busy ? `Tracing ${Math.min(results.length + 1, files.length)} of ${files.length}…` : 'Trace images'}
            </button>
            <span className="inline-flex items-center gap-2 text-sm text-neutral-400"><LockKeyhole size={14} aria-hidden="true" /> Runs on your device</span>
          </div>
        </fieldset>
        <p role="status" className="mt-4 text-sm text-neutral-400 empty:hidden">{notice || (busy ? `${results.length} of ${files.length} processed.` : results.length ? `${successful.length} of ${results.length} traced.` : '')}</p>
      </form>

      {results.length > 0 && (
        <section className="mt-7" aria-labelledby="vector-results">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="vector-results" className="text-xl font-semibold">Results</h2>
            {successful.length > 1 && <button type="button" disabled={busy || zipping} className={`${buttonClass} border border-neutral-700 disabled:opacity-45`} onClick={downloadBatch}><Download size={16} aria-hidden="true" /> {zipping ? 'Creating ZIP…' : 'Download ZIP'}</button>}
          </div>
          <ul className="divide-y divide-neutral-700 border-y border-neutral-700">
            {results.map((result, index) => (
              <li key={index} className="flex flex-wrap items-center gap-3 py-3">
                {'error' in result ? (
                  <div className="min-w-0 text-sm"><p className="break-all font-semibold">{result.name}</p><p className="mt-1 text-red-300">{result.error}</p></div>
                ) : (
                  <>
                    <img src={result.previewUrl} alt={`Traced preview of ${result.name}`} className="size-16 rounded-md bg-[#f4f3ef] object-contain p-1.5" />
                    <span className="min-w-24 flex-1 break-all text-sm font-semibold">{result.filename}</span>
                    <a href={result.downloadUrl} download={result.filename} className={`${buttonClass} border border-neutral-700`} aria-label={`Download ${result.filename}`}><Download size={16} aria-hidden="true" /> Download</a>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
