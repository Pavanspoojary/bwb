import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Download, File as FileIcon, FolderOpen, Link2, LoaderCircle, Plus, Upload, X } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { convertFile, type FileOptions } from '../lib/converters/convert-file'
import { FILE_GROUPS, IMAGE_OUTPUTS, fileExtension, formatInfo, formatLabel, formatsFor, normalizeExtension, type FileCategory } from '../lib/converters/file-formats'
import { formatBytes } from '../lib/converters/images'

export interface PreferredFormat {
  source?: string
  target: string
}

interface QueueItem {
  id: number
  file: File
  source: string
  category?: FileCategory
  /** Targets this file can actually reach in this browser. */
  outputs: string[]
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
  const [sourceMenuOpen, setSourceMenuOpen] = useState(false)
  const [urlOpen, setUrlOpen] = useState(false)
  const [remoteUrl, setRemoteUrl] = useState('')
  const [urlBusy, setUrlBusy] = useState(false)
  const [sourceNotice, setSourceNotice] = useState<string | null>(null)
  const sourceMenuRef = useRef<HTMLDivElement>(null)
  const [quality, setQuality] = useState(85)
  const [maxWidth, setMaxWidth] = useState('')
  const busy = active !== null
  const pending = items.filter((item) => item.category && item.target && !item.result)
  const hasImage = items.some((item) => item.category === 'image')
  const hasMedia = items.some((item) => item.category === 'video' || item.category === 'audio')

  useEffect(() => {
    const liveUrls = urls.current
    mounted.current = true
    return () => {
      mounted.current = false
      liveUrls.forEach((url) => URL.revokeObjectURL(url))
      liveUrls.clear()
    }
  }, [])

  useEffect(() => {
    if (!sourceMenuOpen) return
    function onPointerDown(event: PointerEvent) {
      if (sourceMenuRef.current && !sourceMenuRef.current.contains(event.target as Node)) {
        setSourceMenuOpen(false)
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSourceMenuOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sourceMenuOpen])

  async function addFileList(files: File[]) {
    if (running.current || files.length === 0) return

    const additions = await Promise.all(files.map(async (file) => {
      const source = normalizeExtension(fileExtension(file.name))
      const info = formatInfo(source)
      const category = info?.category
      const outputs = category ? formatsFor(category, source) : []
      const available = category === 'video' || category === 'audio'
        ? await (await import('../lib/converters/media'))
          .availableMediaTargets(file, outputs as import('../lib/converters/file-formats').MediaOutput[])
        : outputs
      const defaultTarget = category
        ? category === 'document' && source === 'pdf' ? 'png' : FILE_GROUPS[category].default
        : undefined
      const preferredTarget = preferred && (!preferred.source || normalizeExtension(preferred.source) === source)
        ? preferred.target
        : undefined
      const chosen = preferredTarget && available.includes(preferredTarget) ? preferredTarget : defaultTarget
      const target = chosen && available.includes(chosen) ? chosen : available[0] ?? ''
      return {
        id: latestId.current++,
        file,
        source,
        category,
        outputs: source === 'jpeg' ? [...available, 'jpeg'] : available,
        target: target === 'jpeg' ? 'jpg' : target,
        error: !info
          ? 'This extension is not in the format index yet — add it to the catalog or use a desktop tool.'
          : category
            ? available.length
              ? undefined
              : 'No compatible audio or video track was found in this file.'
            : `${formatLabel(source)} is indexed as ${info.family} (${info.group.title}), but no in-browser engine can convert it yet.`,
      }
    }))
    setItems((current) => [...current, ...additions])
  }

  function addFiles(files: FileList) {
    void addFileList(Array.from(files))
  }

  async function fetchFromUrl() {
    const trimmed = remoteUrl.trim()
    if (!trimmed) return
    setSourceNotice(null)
    setUrlBusy(true)
    try {
      const parsed = new URL(trimmed)
      const res = await fetch(parsed.toString())
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      const rawName = parsed.pathname.split('/').pop() || 'remote-file'
      const file = new File([blob], decodeURIComponent(rawName), { type: blob.type || 'application/octet-stream' })
      await addFileList([file])
      setRemoteUrl('')
      setUrlOpen(false)
    } catch {
      setSourceNotice('Could not fetch that URL directly (CORS or network blocked). Download it to your device and drop it here.')
    } finally {
      setUrlBusy(false)
    }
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
          const blob = await convertFile(item.file, item.category, item.source, normalizeExtension(item.target), options)
          if (!mounted.current) break
          const url = URL.createObjectURL(blob)
          urls.current.add(url)
          const name = `${item.file.name.slice(0, item.file.name.lastIndexOf('.')) || 'converted'}.${item.target}`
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
        className={`rounded-2xl border border-dashed transition-colors ${dragging ? 'border-brand-signal bg-brand-accent/10' : 'border-neutral-700 bg-converter-surface'} ${items.length ? 'px-4 py-4 sm:px-5' : 'flex min-h-[256px] flex-col items-center justify-center p-7 text-center'}`}
      >
        {items.length ? (
          <>
            <ul className="divide-y divide-neutral-800">
              {items.map((item) => (
                <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileIcon className="size-5 shrink-0 text-neutral-400" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium" title={item.file.name}>{item.file.name}</p>
                      <p className="mt-1 truncate text-xs text-neutral-400">
                        {formatBytes(item.file.size)} · {formatLabel(item.source)}
                        {item.category ? ` → ${FILE_GROUPS[item.category].label}` : ''}
                      </p>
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
                        {item.outputs.map((format) => format === 'jpeg' ? (
                          <optgroup key={format} label="JPEG">
                            <option value="jpg">JPG (.jpg)</option>
                            <option value="jpeg">JPEG (.jpeg)</option>
                          </optgroup>
                        ) : <option key={format} value={format}>{formatLabel(format)}</option>)}
                        {item.category === 'image' && item.source !== 'jpeg' && (IMAGE_OUTPUTS as readonly string[]).includes(item.source) && <option value={item.source}>{formatLabel(item.source)} (keep)</option>}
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
                    <a
                      className="col-span-2 inline-flex w-fit items-center gap-2 rounded-lg bg-brand-accent px-3.5 py-2 text-sm font-semibold text-brand-ink shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:col-span-1"
                      href={item.result.url}
                      download={item.result.name}
                      aria-label={`Download ${item.result.name}`}
                    >
                      <Download className="size-4 shrink-0" aria-hidden="true" />
                      <span>Download</span>
                      <span className="border-l border-brand-ink/20 pl-2 text-xs font-medium opacity-75">
                        {formatBytes(item.result.size)}
                      </span>
                    </a>
                  )}
                  {item.result && (item.category === 'image' || item.target === 'pdf') && (
                    <div className="col-span-full flex flex-wrap items-center gap-2 pt-1 text-[11px] text-neutral-400">
                      <span>Next:</span>
                      {item.category === 'image' && (
                        <>
                          <Link to="/privacy-tools/image-metadata-remover/" className="rounded border border-neutral-800 px-2 py-0.5 hover:border-neutral-700 hover:text-neutral-200">Strip EXIF</Link>
                          <Link to="/id-tools/image-compressor/" className="rounded border border-neutral-800 px-2 py-0.5 hover:border-neutral-700 hover:text-neutral-200">Compress to KB</Link>
                        </>
                      )}
                      {item.target === 'pdf' && (
                        <>
                          <Link to="/pdf-tools/merge-pdf/" className="rounded border border-neutral-800 px-2 py-0.5 hover:border-neutral-700 hover:text-neutral-200">Merge PDFs</Link>
                          <Link to="/pdf-tools/sign-pdf/" className="rounded border border-neutral-800 px-2 py-0.5 hover:border-neutral-700 hover:text-neutral-200">Sign PDF</Link>
                          <Link to="/id-tools/pdf-compressor/" className="rounded border border-neutral-800 px-2 py-0.5 hover:border-neutral-700 hover:text-neutral-200">Compress PDF</Link>
                        </>
                      )}
                    </div>
                  )}
                  {active === item.id && <p role="status" className="col-span-2 flex items-center gap-2 text-sm text-neutral-300 sm:col-span-1"><LoaderCircle className="size-4 motion-safe:animate-spin" /> Converting</p>}
                  {item.error && <p role="alert" className="col-span-full max-w-prose text-sm text-neutral-400">{item.error}</p>}
                </li>
              ))}
            </ul>
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${CONTROL} mt-3 inline-flex items-center gap-2 disabled:opacity-50`}>
              <Plus className="size-4" aria-hidden="true" /> Add files
            </button>
          </>
        ) : (
          <>
            <span className="mb-5 grid size-12 place-items-center rounded-xl border border-neutral-700/80 bg-neutral-900 text-brand-signal">
              <Upload className="size-5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div ref={sourceMenuRef} className="relative inline-flex">
              <div className="inline-flex overflow-hidden rounded-lg bg-brand-accent text-brand-ink shadow-sm">
                <button
                  type="button"
                  onClick={() => {
                    setSourceMenuOpen(false)
                    setSourceNotice(null)
                    input.current?.click()
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  <FolderOpen className="size-4" aria-hidden="true" />
                  <span>Choose files</span>
                </button>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={sourceMenuOpen}
                  aria-label="More file sources"
                  onClick={() => setSourceMenuOpen((open) => !open)}
                  className="inline-flex items-center border-l border-neutral-950/20 px-3 py-3 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  <ChevronDown
                    className={`size-4 transition-transform duration-150 ${sourceMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {sourceMenuOpen && (
                <div
                  role="menu"
                  aria-label="File sources"
                  className="absolute left-0 top-full z-20 mt-1.5 w-56 overflow-hidden rounded-xl border border-neutral-700 bg-neutral-900 py-1 text-left shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSourceMenuOpen(false)
                      setSourceNotice(null)
                      setUrlOpen(false)
                      input.current?.click()
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-neutral-100 hover:bg-neutral-800"
                  >
                    <FolderOpen className="size-4 text-brand-signal" aria-hidden="true" />
                    <span>From Device</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSourceMenuOpen(false)
                      setSourceNotice(null)
                      setUrlOpen(true)
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-neutral-100 hover:bg-neutral-800"
                  >
                    <Link2 className="size-4 text-brand-signal" aria-hidden="true" />
                    <span>From URL</span>
                  </button>
                </div>
              )}
            </div>

            {urlOpen && (
              <div className="mt-4 flex w-full max-w-md items-center gap-2">
                <input
                  type="url"
                  value={remoteUrl}
                  onChange={(e) => setRemoteUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void fetchFromUrl()
                    }
                  }}
                  placeholder="https://example.com/file.png"
                  aria-label="Remote file URL"
                  className={`${CONTROL} flex-1 min-w-0`}
                />
                <button
                  type="button"
                  disabled={urlBusy || !remoteUrl.trim()}
                  onClick={() => void fetchFromUrl()}
                  className="rounded-lg bg-brand-accent px-3.5 py-2 text-xs font-semibold text-brand-ink hover:bg-brand-hover disabled:opacity-50"
                >
                  {urlBusy ? 'Loading...' : 'Add'}
                </button>
              </div>
            )}

            {sourceNotice && (
              <p role="status" className="mt-3 max-w-md text-xs text-neutral-400">
                {sourceNotice}
              </p>
            )}

            <p className="mt-3 text-sm text-neutral-400">{dragging ? 'Release to add your files' : 'or drag and drop them here'}</p>
          </>
        )}
      </div>
      {preferred?.source && <p className="text-center text-sm text-brand-signal" role="status">New {formatLabel(preferred.source)} files will convert to {formatLabel(preferred.target)}.</p>}
      {items.length > 0 && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          {(hasImage || hasMedia) && (
            <details className="min-w-0 flex-1 text-sm text-neutral-300">
              <summary className="flex w-fit cursor-pointer items-center gap-2 py-2">Image and media settings <ChevronDown className="size-4" /></summary>
              <div className="flex flex-wrap items-end gap-4 pb-1 pt-2">
                <label className="grid gap-2">
                  Quality for JPG, WebP, AVIF, video and audio · {quality}%
                  <input type="range" min="10" max="100" value={quality} disabled={busy} onChange={(e) => setQuality(Number(e.target.value))} className="accent-brand-accent" />
                </label>
                {hasImage && (
                  <label className="grid gap-1">
                    Max width (px)
                    <input className={`${CONTROL} w-28`} type="number" min="1" max="12000" placeholder="Original" value={maxWidth} disabled={busy} onChange={(e) => setMaxWidth(e.target.value)} />
                  </label>
                )}
              </div>
              <p className="mt-2 text-xs text-neutral-400">Animated and multi-page images use the first frame. Video and audio outputs depend on what this browser can encode.</p>
            </details>
          )}
          {pending.length > 0 && (
            <button type="submit" disabled={busy} className="ml-auto rounded-lg bg-brand-accent px-5 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-hover disabled:opacity-60">
              {busy ? 'Converting…' : `Convert ${pending.length} ${pending.length === 1 ? 'file' : 'files'}`}
            </button>
          )}
          {pending.length === 0 && items.some((item) => item.result) && <p role="status" className="ml-auto flex items-center gap-2 py-2 text-sm text-neutral-300"><Check className="size-4 text-brand-signal" /> Downloads ready</p>}
        </div>
      )}
    </form>
  )
}
