import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Download, File, LoaderCircle, Plus, Upload, X } from 'lucide-react'
import { convertFile, type FileOptions } from '../lib/converters/convert-file'
import { fileCategory, fileExtension, formatLabel, formatsFor, normalizeExtension, type FileCategory } from '../lib/converters/file-formats'
import { formatBytes } from '../lib/converters/images'

export interface PreferredFormat {
  source: string
  target: string
}

interface QueueItem {
  id: number
  file: File
  source: string
  category?: FileCategory
  target: string
  result?: { url: string; name: string; size: number }
  error?: string
}

const CONTROL = 'rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100'

export function FileConverter({ preferred }: { preferred: PreferredFormat | null }) {
  const input = useRef<HTMLInputElement>(null)
  const latestId = useRef(0)
  const urls = useRef(new Set<string>())
  const mounted = useRef(false)
  const running = useRef(false)
  const [items, setItems] = useState<QueueItem[]>([])
  const [active, setActive] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [quality, setQuality] = useState(85)
  const [maxWidth, setMaxWidth] = useState('')
  const busy = active !== null
  const pending = items.filter((item) => item.category && !item.result)
  const hasImage = items.some((item) => item.category === 'image')

  useEffect(() => {
    const liveUrls = urls.current
    mounted.current = true
    return () => {
      mounted.current = false
      liveUrls.forEach((url) => URL.revokeObjectURL(url))
      liveUrls.clear()
    }
  }, [])

  function addFiles(files: FileList) {
    if (running.current) return

    const additions = Array.from(files, (file) => {
      const source = normalizeExtension(fileExtension(file.name))
      const category = fileCategory(source)
      const outputs = category ? formatsFor(category, source) : []
      const defaultTarget = category && { image: 'webp', video: 'mp4', audio: 'mp3', data: 'json' }[category]
      const chosen = preferred?.source === source ? preferred.target : defaultTarget
      return {
        id: latestId.current++,
        file,
        source,
        category,
        target: chosen && outputs.includes(chosen) ? chosen : outputs[0] ?? '',
        error: category ? undefined : 'This file format is unsupported.',
      }
    })
    setItems((current) => [...current, ...additions])
  }

  function updateItem(item: QueueItem, patch?: Partial<QueueItem>) {
    if (item.result) {
      URL.revokeObjectURL(item.result.url)
      urls.current.delete(item.result.url)
    }
    setItems((current) => patch
      ? current.map((entry) => entry.id === item.id ? { ...entry, result: undefined, ...patch } : entry)
      : current.filter((entry) => entry.id !== item.id))
  }

  async function convertQueue() {
    if (running.current || pending.length === 0) return
    running.current = true
    const options: FileOptions = { quality, maxWidth: maxWidth ? Math.max(1, Math.min(12_000, Math.round(Number(maxWidth)))) : undefined }
    try {
      for (const item of pending) {
        if (!mounted.current || !item.category) break
        setActive(item.id)
        try {
          const blob = await convertFile(item.file, item.category, item.source, item.target, options)
          if (!mounted.current) break
          const url = URL.createObjectURL(blob)
          urls.current.add(url)
          const name = `${item.file.name.slice(0, item.file.name.lastIndexOf('.')) || 'converted'}.${item.target === 'jpeg' ? 'jpg' : item.target}`
          updateItem(item, { result: { url, name, size: blob.size }, error: undefined })
        } catch (error) {
          if (mounted.current) updateItem(item, { error: error instanceof Error ? error.message : 'Conversion failed.' })
        }
      }
    } finally {
      running.current = false
      if (mounted.current) setActive(null)
    }
  }

  return (
    <form
      id="workbench"
      aria-label="File converter"
      noValidate
      className="space-y-4"
      onSubmit={(event) => { event.preventDefault(); void convertQueue() }}
    >
      <input
        ref={input}
        type="file"
        aria-label="Choose files"
        hidden
        multiple
        onChange={(event) => {
          if (event.currentTarget.files) addFiles(event.currentTarget.files)
          event.currentTarget.value = ''
        }}
      />
      <div
        onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true) }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          addFiles(event.dataTransfer.files)
        }}
        className={`rounded-2xl border border-dashed transition-colors ${dragging ? 'border-amber-400 bg-amber-400/10' : 'border-neutral-700 bg-converter-surface'} ${items.length ? 'px-4 py-4 sm:px-5' : 'flex min-h-[256px] flex-col items-center justify-center p-7 text-center'}`}
      >
        {items.length ? (
          <>
            <ul className="divide-y divide-neutral-800">
              {items.map((item) => (
                <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                  <div className="flex min-w-0 items-center gap-3">
                    <File className="size-5 shrink-0 text-neutral-400" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium" title={item.file.name}>{item.file.name}</p>
                      <p className="mt-1 text-xs text-neutral-400">{formatBytes(item.file.size)}</p>
                    </div>
                  </div>
                  <div className="col-start-2 row-start-1 flex items-center justify-end gap-2">
                    {item.category && (
                      <select
                        className={`${CONTROL} min-w-23`}
                        aria-label={`Output format for ${item.file.name}`}
                        value={item.target}
                        disabled={busy}
                        onChange={(event) => updateItem(item, { target: event.target.value, error: undefined })}
                      >
                        {formatsFor(item.category, item.source).map((format) =>
                          <option key={format} value={format}>{formatLabel(format)}</option>
                        )}
                        {item.category === 'image' && item.source !== 'svg' && <option value={item.source}>{formatLabel(item.source)} (keep)</option>}
                      </select>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${item.file.name}`}
                      disabled={busy}
                      className="rounded-md p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-50"
                      onClick={() => updateItem(item)}
                    ><X className="size-4" /></button>
                  </div>
                  {item.result && (
                    <a className={`${CONTROL} col-span-2 flex w-fit items-center gap-2 sm:col-span-1`} href={item.result.url} download={item.result.name} aria-label={`Download ${item.result.name}`}>
                      <Download className="size-4 text-amber-300" aria-hidden="true" /> Download <span className="text-xs text-neutral-400">{formatBytes(item.result.size)}</span>
                    </a>
                  )}
                  {active === item.id && <p role="status" className="col-span-2 flex items-center gap-2 text-sm text-neutral-300 sm:col-span-1"><LoaderCircle className="size-4 motion-safe:animate-spin" /> Converting</p>}
                  {item.error && <p role="alert" className="col-span-full text-sm text-red-300">{item.error}</p>}
                </li>
              ))}
            </ul>
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${CONTROL} mt-3 inline-flex items-center gap-2 disabled:opacity-50`}>
              <Plus className="size-4" aria-hidden="true" /> Add files
            </button>
          </>
        ) : (
          <>
            <span className="mb-5 grid size-12 place-items-center rounded-xl border border-neutral-700/80 bg-neutral-900 text-amber-300">
              <Upload className="size-5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="rounded-lg bg-amber-300 px-6 py-3 text-sm font-semibold text-neutral-950 hover:bg-amber-200"
            >
              Choose files
            </button>
            <p className="mt-3 text-sm text-neutral-400">{dragging ? 'Release to add your files' : 'or drag and drop them here'}</p>
          </>
        )}
      </div>
      {preferred && <p className="text-center text-sm text-amber-200" role="status">New {formatLabel(preferred.source)} files will convert to {formatLabel(preferred.target)}.</p>}
      {items.length > 0 && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          {hasImage && (
            <details className="min-w-0 flex-1 text-sm text-neutral-300">
              <summary className="flex w-fit cursor-pointer items-center gap-2 py-2">Image settings <ChevronDown className="size-4" /></summary>
              <div className="flex flex-wrap items-end gap-4 pb-1 pt-2">
                <label className="grid gap-2">
                  Quality for JPG, WebP and AVIF · {quality}%
                  <input type="range" min="10" max="100" value={quality} disabled={busy} onChange={(e) => setQuality(Number(e.target.value))} className="accent-amber-300" />
                </label>
                <label className="grid gap-1">
                  Max width (px)
                  <input className={`${CONTROL} w-28`} type="number" min="1" max="12000" placeholder="Original" value={maxWidth} disabled={busy} onChange={(e) => setMaxWidth(e.target.value)} />
                </label>
              </div>
              <p className="mt-2 text-xs text-neutral-400">Animated and multi-page images use the first frame.</p>
            </details>
          )}
          {pending.length > 0 && (
            <button type="submit" disabled={busy} className="ml-auto rounded-lg bg-amber-300 px-5 py-2.5 text-sm font-semibold text-neutral-950 hover:bg-amber-200 disabled:opacity-60">
              {busy ? 'Converting…' : `Convert ${pending.length} ${pending.length === 1 ? 'file' : 'files'}`}
            </button>
          )}
          {pending.length === 0 && items.some((item) => item.result) && <p role="status" className="ml-auto flex items-center gap-2 py-2 text-sm text-neutral-300"><Check className="size-4 text-amber-300" /> Downloads ready</p>}
        </div>
      )}
    </form>
  )
}
