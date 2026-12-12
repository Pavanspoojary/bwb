import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Download, GripVertical, Link2, LoaderCircle, Mic, Paperclip, Pause, Play, RotateCcw, Upload, X } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { BatchDropCallout } from './FileDropzone'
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
  thumbUrl?: string
  /** Targets this file can actually reach in this browser. */
  outputs: string[]
  target: string
  result?: { url: string; name: string; size: number }
  error?: string
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function AudioRowPlayer({ file }: { file: File }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [src, setSrc] = useState('')
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  const seed = file.name.length * 13 + file.size
  const bars = Array.from({ length: 28 }, (_, i) => {
    const raw = Math.abs(Math.sin((i + 1) * 0.72 + seed * 0.03) * 0.65 + Math.cos(i * 1.35) * 0.35)
    return Math.max(18, Math.min(100, Math.round(raw * 100)))
  })
  const progress = duration > 0 ? current / duration : 0

  const toggle = () => {
    const el = audioRef.current
    if (!el) return
    if (playing) {
      el.pause()
    } else {
      void el.play()
    }
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
      <audio
        ref={audioRef}
        src={src || undefined}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrent(0) }}
      />
      <span className="tabular-nums text-xs text-neutral-400">{formatDuration(current)}</span>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Seek ${file.name}`}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(current)}
        onClick={(e) => {
          const el = audioRef.current
          if (!el || !duration) return
          const rect = e.currentTarget.getBoundingClientRect()
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
          el.currentTime = ratio * duration
          setCurrent(el.currentTime)
        }}
        className="flex h-7 min-w-[90px] flex-1 cursor-pointer items-center gap-[2.5px]"
      >
        {bars.map((height, idx) => {
          const active = idx / bars.length <= progress
          return (
            <span
              key={idx}
              style={{ height: `${height}%` }}
              className={`w-[2.5px] flex-1 rounded-full transition-colors ${active ? 'bg-white' : 'bg-neutral-600/75'}`}
            />
          )
        })}
      </div>
      <span className="tabular-nums text-xs text-neutral-400">{formatDuration(duration)}</span>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${file.name}` : `Play ${file.name}`}
        className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-neutral-950 shadow-sm transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
      >
        {playing ? <Pause className="size-3.5 fill-current" aria-hidden="true" /> : <Play className="size-3.5 translate-x-[0.5px] fill-current" aria-hidden="true" />}
      </button>
    </div>
  )
}

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal'

function extBadgeColor(category?: FileCategory, ext?: string): string {
  if (category === 'video' || category === 'audio') return 'text-violet-400'
  if (category === 'document' || ext === 'pdf') return 'text-rose-400'
  if (category === 'image') return 'text-emerald-400'
  if (ext === 'zip' || ext === 'json' || ext === 'csv') return 'text-amber-400'
  return 'text-sky-400'
}

export function FileConverter({ preferred }: { preferred: PreferredFormat | null }) {
  const input = useRef<HTMLInputElement>(null)
  const latestId = useRef(0)
  const urls = useRef(new Set<string>())
  const mounted = useRef(false)
  const running = useRef(false)
  const [items, setItems] = useState<QueueItem[]>([])
  const [active, setActive] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dragItemId, setDragItemId] = useState<number | null>(null)
  const [dragOverId, setDragOverId] = useState<number | null>(null)
  const [urlOpen, setUrlOpen] = useState(false)
  const [remoteUrl, setRemoteUrl] = useState('')
  const [urlBusy, setUrlBusy] = useState(false)
  const [sourceNotice, setSourceNotice] = useState<string | null>(null)
  const [quality, setQuality] = useState(85)
  const [maxWidth, setMaxWidth] = useState('')
  const busy = active !== null
  const pending = items.filter((item) => item.category && item.target && !item.result)
  const doneItems = items.filter((item) => Boolean(item.result))
  const failedItems = items.filter((item) => Boolean(item.error))
  const hasImage = items.some((item) => item.category === 'image')
  const hasMedia = items.some((item) => item.category === 'video' || item.category === 'audio')
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0)
  const doneBytes = doneItems.reduce((sum, item) => sum + item.file.size, 0)
  const progressPct = items.length ? Math.round((doneItems.length / items.length) * 100) : 0

  function moveItem(fromId: number, toId: number) {
    if (fromId === toId || busy) return
    setItems((current) => {
      const fromIndex = current.findIndex((entry) => entry.id === fromId)
      const toIndex = current.findIndex((entry) => entry.id === toId)
      if (fromIndex === -1 || toIndex === -1) return current
      const next = [...current]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return next
    })
  }

  function stepItem(id: number, delta: -1 | 1) {
    if (busy) return
    setItems((current) => {
      const index = current.findIndex((entry) => entry.id === id)
      const nextIndex = index + delta
      if (index === -1 || nextIndex < 0 || nextIndex >= current.length) return current
      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(nextIndex, 0, moved)
      return next
    })
  }

  useEffect(() => {
    const liveUrls = urls.current
    mounted.current = true
    return () => {
      mounted.current = false
      liveUrls.forEach((url) => URL.revokeObjectURL(url))
      liveUrls.clear()
    }
  }, [])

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
      let thumbUrl: string | undefined
      if (category === 'image' && file.type.startsWith('image/')) {
        thumbUrl = URL.createObjectURL(file)
        urls.current.add(thumbUrl)
      }
      return {
        id: latestId.current++,
        file,
        source,
        category,
        thumbUrl,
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
    if (!patch && item.thumbUrl) {
      URL.revokeObjectURL(item.thumbUrl)
      urls.current.delete(item.thumbUrl)
    }
    setItems((current) => patch
      ? current.map((entry) => entry.id === item.id ? { ...entry, result: undefined, ...patch } : entry)
      : current.filter((entry) => entry.id !== item.id))
  }

  async function convertOne(item: QueueItem, options: FileOptions) {
    if (!mounted.current || !item.category) return
    setActive(item.id)
    try {
      const blob = await convertFile(item.file, item.category, item.source, normalizeExtension(item.target), options)
      if (!mounted.current) return
      const url = URL.createObjectURL(blob)
      urls.current.add(url)
      const name = `${item.file.name.slice(0, item.file.name.lastIndexOf('.')) || 'converted'}.${item.target}`
      updateItem(item, { result: { url, name, size: blob.size }, error: undefined })
    } catch (error) {
      if (mounted.current) updateItem(item, { error: error instanceof Error ? error.message : 'Conversion failed.' })
    }
  }

  async function convertQueue() {
    if (running.current || pending.length === 0) return
    running.current = true
    const options: FileOptions = { quality, maxWidth: maxWidth ? Math.max(1, Math.min(12_000, Math.round(Number(maxWidth)))) : undefined }
    try {
      for (const item of pending) {
        if (!mounted.current || !item.category) break
        await convertOne(item, options)
      }
    } finally {
      running.current = false
      if (mounted.current) setActive(null)
    }
  }

  async function retryItem(item: QueueItem) {
    if (running.current || !item.category) return
    running.current = true
    const options: FileOptions = { quality, maxWidth: maxWidth ? Math.max(1, Math.min(12_000, Math.round(Number(maxWidth)))) : undefined }
    try {
      await convertOne(item, options)
    } finally {
      running.current = false
      if (mounted.current) setActive(null)
    }
  }

  function clearDone() {
    if (busy) return
    const removeDoneOnly = doneItems.length > 0
    setItems((current) =>
      current.filter((item) => {
        const shouldRemove = removeDoneOnly ? Boolean(item.result) : true
        if (shouldRemove && item.result) {
          URL.revokeObjectURL(item.result.url)
          urls.current.delete(item.result.url)
        }
        if (shouldRemove && item.thumbUrl) {
          URL.revokeObjectURL(item.thumbUrl)
          urls.current.delete(item.thumbUrl)
        }
        return !shouldRemove
      }),
    )
  }

  function downloadAll() {
    doneItems.forEach((item, index) => {
      if (!item.result) return
      const { url, name } = item.result
      window.setTimeout(() => {
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = name
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
      }, index * 120)
    })
  }

  const ringRadius = 15
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - progressPct / 100)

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

      {items.length === 0 && <BatchDropCallout />}

      <div className="rounded-2xl border border-neutral-800/90 bg-neutral-950/90 p-2.5">
        <div
          role="button"
          tabIndex={busy ? -1 : 0}
          aria-disabled={busy}
          onClick={() => {
            if (!busy && !urlOpen) input.current?.click()
          }}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ' ') && !busy && event.target === event.currentTarget) {
              event.preventDefault()
              input.current?.click()
            }
          }}
          onDragOver={(event) => {
            if (dragItemId !== null) return
            event.preventDefault()
            if (!busy) setDragging(true)
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
          }}
          onDrop={(event) => {
            if (dragItemId !== null) return
            event.preventDefault()
            setDragging(false)
            addFiles(event.dataTransfer.files)
          }}
          className={`cursor-pointer rounded-xl border border-dashed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
            dragging
              ? 'border-brand-signal bg-brand-accent/10'
              : 'border-neutral-700/70 bg-neutral-900/20 hover:border-neutral-600 hover:bg-neutral-900/35'
          } ${busy ? 'pointer-events-none opacity-60' : ''} ${
            items.length ? 'px-4 py-5 text-center' : 'flex min-h-[210px] flex-col items-center justify-center px-6 py-8 text-center'
          }`}
        >
          <span className={`mx-auto grid place-items-center rounded-xl border border-neutral-800 bg-neutral-900/90 text-neutral-300 ${items.length ? 'mb-2.5 size-9' : 'mb-4 size-11'}`}>
            <Upload className={items.length ? 'size-4' : 'size-4.5'} strokeWidth={1.7} aria-hidden="true" />
          </span>

          <p className="text-sm text-neutral-200 sm:text-[15px]">
            {dragging ? (
              'Release to add files'
            ) : (
              <>
                {'Drop files here or '}
                <button
                  type="button"
                  disabled={busy}
                  onClick={(event) => {
                    event.stopPropagation()
                    setSourceNotice(null)
                    input.current?.click()
                  }}
                  className="font-medium text-white underline underline-offset-4 decoration-neutral-400 hover:decoration-white focus-visible:outline-none"
                >
                  browse
                </button>
              </>
            )}
          </p>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-neutral-500">
            <span>Any file · 100% client-side</span>
            <span>·</span>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                setSourceNotice(null)
                setUrlOpen((open) => !open)
              }}
              className="inline-flex items-center gap-1 text-neutral-400 hover:text-neutral-200"
            >
              <Link2 className="size-3" aria-hidden="true" />
              <span>From URL</span>
            </button>
          </div>

          {urlOpen && (
            <div
              onClick={(event) => event.stopPropagation()}
              className="mx-auto mt-4 flex w-full max-w-md items-center gap-2"
            >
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
                className={`${CONTROL} flex-1 min-w-0 py-2 text-sm`}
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
            <p role="status" className="mx-auto mt-3 max-w-md text-xs text-neutral-400">
              {sourceNotice}
            </p>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-2.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 px-2 pt-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative grid size-9 shrink-0 place-items-center" aria-hidden="true">
                  <svg className="size-9 -rotate-90" viewBox="0 0 36 36">
                    <circle
                      cx="18"
                      cy="18"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className="text-neutral-800"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="text-neutral-100 transition-[stroke-dashoffset] duration-300"
                    />
                  </svg>
                  <span className="absolute text-[9px] font-semibold tabular-nums text-neutral-200">
                    {progressPct}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-neutral-200 sm:text-sm">
                    <span className="font-semibold text-white">{doneItems.length}</span>
                    {' of '}
                    <span className="font-semibold text-white">{items.length}</span>
                    {' converted'}
                    {failedItems.length > 0 && (
                      <span className="text-red-400">{` · ${failedItems.length} failed`}</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {doneItems.length > 0
                      ? `${formatBytes(doneBytes)} of ${formatBytes(totalBytes)}`
                      : `${formatBytes(totalBytes)} total`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={clearDone}
                className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-neutral-200 disabled:opacity-50"
              >
                {doneItems.length > 0 ? 'Clear done' : 'Clear all'}
              </button>
            </div>

            <ul className="space-y-2">
              {items.map((item) => {
                const extLabel = (item.source || 'FILE').slice(0, 4).toUpperCase()
                const isWorking = active === item.id
                const isDragged = dragItemId === item.id
                const isDropTarget = dragOverId === item.id && dragItemId !== null && dragItemId !== item.id
                const isAudio = item.category === 'audio'
                return (
                  <li
                    key={item.id}
                    draggable={!busy && items.length > 1}
                    onDragStart={(event) => {
                      if (busy || items.length < 2) return
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', String(item.id))
                      setDragItemId(item.id)
                    }}
                    onDragOver={(event) => {
                      if (dragItemId === null || busy) return
                      event.preventDefault()
                      event.stopPropagation()
                      event.dataTransfer.dropEffect = 'move'
                      if (dragOverId !== item.id) setDragOverId(item.id)
                    }}
                    onDrop={(event) => {
                      if (dragItemId === null || busy) return
                      event.preventDefault()
                      event.stopPropagation()
                      moveItem(dragItemId, item.id)
                      setDragItemId(null)
                      setDragOverId(null)
                    }}
                    onDragEnd={() => {
                      setDragItemId(null)
                      setDragOverId(null)
                    }}
                    className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-neutral-800/85 bg-neutral-900/55 px-3.5 py-2.5 transition-colors sm:flex-nowrap sm:gap-3 ${
                      isDragged ? 'opacity-45' : ''
                    } ${isDropTarget ? 'border-brand-signal/60 bg-neutral-800/60' : ''}`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        disabled={busy || items.length < 2}
                        aria-label={`Reorder ${item.file.name} (use Up or Down arrow keys, or drag)`}
                        onKeyDown={(event) => {
                          if (event.key === 'ArrowUp') {
                            event.preventDefault()
                            stepItem(item.id, -1)
                          } else if (event.key === 'ArrowDown') {
                            event.preventDefault()
                            stepItem(item.id, 1)
                          }
                        }}
                        className="grid size-6 shrink-0 cursor-grab place-items-center rounded text-neutral-600 transition-colors hover:bg-neutral-800 hover:text-neutral-300 active:cursor-grabbing disabled:cursor-default disabled:opacity-40"
                      >
                        <GripVertical className="size-3.5" aria-hidden="true" />
                      </button>

                      <div className="relative grid size-9 shrink-0 place-items-center">
                        {item.thumbUrl ? (
                          <img
                            src={item.thumbUrl}
                            alt=""
                            onError={() => updateItem(item, { thumbUrl: undefined })}
                            className="size-9 rounded-lg border border-neutral-700/60 object-cover"
                          />
                        ) : isAudio ? (
                          <span className="grid size-9 place-items-center text-neutral-400">
                            <Mic className="size-4" aria-hidden="true" />
                          </span>
                        ) : item.category === 'document' || item.source === 'pdf' ? (
                          <span className="grid size-9 place-items-center text-neutral-400">
                            <Paperclip className="size-4" aria-hidden="true" />
                          </span>
                        ) : (
                          <span className={`grid size-9 place-items-center rounded-xl border border-neutral-800 bg-neutral-900 text-[10px] font-bold tracking-wider ${extBadgeColor(item.category, item.source)}`}>
                            {extLabel}
                          </span>
                        )}

                        {item.result && (
                          <span
                            title="Converted"
                            className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-emerald-500 text-neutral-950 ring-2 ring-neutral-950"
                          >
                            <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                          </span>
                        )}
                        {!item.result && item.error && (
                          <span
                            title="Failed"
                            className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-red-500 text-[9px] font-bold text-white ring-2 ring-neutral-950"
                          >
                            !
                          </span>
                        )}
                        {isWorking && (
                          <span
                            title="Converting"
                            className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-neutral-800 text-brand-signal ring-2 ring-neutral-950"
                          >
                            <LoaderCircle className="size-2.5 motion-safe:animate-spin" aria-hidden="true" />
                          </span>
                        )}
                      </div>

                      {isAudio && !item.error ? (
                        <AudioRowPlayer file={item.file} />
                      ) : (
                        <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-neutral-100" title={item.file.name}>
                              {item.file.name}
                            </p>
                            {item.error && (
                              <p role="alert" className="truncate text-xs text-red-400" title={item.error}>
                                {item.error}
                              </p>
                            )}
                          </div>
                          {!item.error && (
                            <span className="shrink-0 tabular-nums text-xs text-neutral-400">
                              {formatBytes(item.file.size)}
                              {item.result ? ` → ${formatBytes(item.result.size)}` : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                      {item.category && (
                        <select
                          className={`${CONTROL} min-w-20`}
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

                      {item.error && item.category && (
                        <button
                          type="button"
                          aria-label={`Retry ${item.file.name}`}
                          disabled={busy}
                          onClick={() => void retryItem(item)}
                          className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-50"
                        >
                          <RotateCcw className="size-4" aria-hidden="true" />
                        </button>
                      )}

                      {item.result && (
                        <a
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-3 py-1.5 text-xs font-semibold text-brand-ink shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                          href={item.result.url}
                          download={item.result.name}
                          aria-label={`Download ${item.result.name}`}
                        >
                          <Download className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>Download</span>
                        </a>
                      )}

                      <button
                        type="button"
                        aria-label={`Remove ${item.file.name}`}
                        disabled={busy}
                        className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200 disabled:opacity-50"
                        onClick={() => updateItem(item)}
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    </div>

                    {item.result && (item.category === 'image' || item.target === 'pdf') && (
                      <div className="flex w-full flex-wrap items-center gap-2 pt-1 text-[11px] text-neutral-400">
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
                  </li>
                )
              })}
            </ul>
          </div>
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
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {doneItems.length > 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={downloadAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm font-medium text-neutral-100 hover:border-neutral-600 hover:bg-neutral-800 disabled:opacity-50"
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Download all ({doneItems.length})</span>
              </button>
            )}
            {pending.length > 0 && (
              <button type="submit" disabled={busy} className="rounded-lg bg-brand-accent px-5 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-hover disabled:opacity-60">
                {busy ? 'Converting…' : `Convert ${pending.length} ${pending.length === 1 ? 'file' : 'files'}`}
              </button>
            )}
          </div>
        </div>
      )}
      {doneItems.length > 0 && !busy && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800/70 bg-neutral-950/60 px-3.5 py-2.5 text-xs">
          <span className="text-neutral-500">Next step:</span>
          <div className="flex flex-wrap items-center gap-2">
            {doneItems[0]?.target === 'pdf' ? (
              <>
                <Link to="/pdf-tools/compress-pdf/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Compress PDF</Link>
                <Link to="/pdf-tools/sign-pdf/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Sign PDF</Link>
                <Link to="/pdf-tools/merge-pdf/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Merge PDF</Link>
              </>
            ) : ['png', 'jpeg', 'jpg', 'webp', 'avif'].includes(doneItems[0]?.target ?? '') ? (
              <>
                <Link to="/image-tools/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Compress Image</Link>
                <Link to="/privacy-tools/image-metadata-remover/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Strip EXIF</Link>
                <Link to="/pdf-tools/jpg-to-pdf/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Images to PDF</Link>
              </>
            ) : ['csv', 'json', 'xlsx', 'tsv'].includes(doneItems[0]?.target ?? '') ? (
              <>
                <Link to="/data-tools/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Table Viewer</Link>
                <Link to="/data-tools/chart-maker/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Chart Maker</Link>
              </>
            ) : (
              <>
                <Link to="/media-tools/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Trim Media</Link>
                <Link to="/privacy-tools/" className="rounded-full border border-neutral-800 px-2.5 py-1 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100">Privacy Tools</Link>
              </>
            )}
          </div>
        </div>
      )}
    </form>
  )
}
