import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { FileDropzone } from '../FileDropzone'
import { runFfmpegJob } from '../../lib/converters/ffmpeg-media'
import { formatBytes } from '../../lib/converters/images'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'

function formatSec(sec: number): string {
  const s = Math.max(0, sec)
  const m = Math.floor(s / 60)
  const rem = (s % 60).toFixed(1)
  return `${m}:${Number(rem) < 10 ? '0' : ''}${rem}`
}

/* ----------------------------------------------------------- Trim Video --- */

export function TrimVideoTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(10)
  const [fastCopy, setFastCopy] = useState(true)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])
  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const onFile = (f: File) => {
    setFile(f)
    setOutUrl('')
    setError('')
    setStart(0)
    setPreviewUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(f) })
  }

  const trim = async () => {
    if (!file || end <= start) return
    setBusy(true)
    setError('')
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4'
      const outExt = fastCopy ? ext : 'mp4'
      const blob = await runFfmpegJob(file, `trimmed.${outExt}`, `video/${outExt === 'mp4' ? 'mp4' : 'octet-stream'}`, () => {
        const args = ['-ss', String(start), '-to', String(end)]
        if (fastCopy) args.push('-c', 'copy')
        else args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-c:a', 'aac')
        return args
      })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not trim video.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="video/*,.mp4,.mov,.webm,.mkv,.avi"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change video' : 'Choose video'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop MP4, MOV, WebM, MKV here (up to 128 MB)'}
        onFiles={(files) => { const f = files[0]; if (f) onFile(f) }}
      />
      {previewUrl && (
        <div className="space-y-3">
          <video
            src={previewUrl}
            controls
            onLoadedMetadata={(e) => {
              const d = Math.round(e.currentTarget.duration * 10) / 10 || 10
              setDuration(d)
              setEnd(d)
            }}
            className="max-h-72 w-full rounded-xl border border-neutral-800 bg-black"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-neutral-400">
              <span>Start (s)</span>
              <input type="number" min={0} max={Math.max(0, end - 0.5)} step={0.5} value={start} onChange={(e) => { setStart(Math.max(0, Number(e.target.value))); setOutUrl('') }} className={`${CONTROL} w-20`} />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-neutral-400">
              <span>End (s)</span>
              <input type="number" min={start + 0.5} max={duration || undefined} step={0.5} value={end} onChange={(e) => { setEnd(Math.max(start + 0.5, Number(e.target.value))); setOutUrl('') }} className={`${CONTROL} w-20`} />
            </label>
            <span className="text-xs text-neutral-500">Clip: {formatSec(end - start)}</span>
            <label className="flex items-center gap-1.5 text-xs text-neutral-300">
              <input type="checkbox" checked={fastCopy} onChange={(e) => { setFastCopy(e.target.checked); setOutUrl('') }} className="accent-brand-accent" />
              <span>Fast lossless cut</span>
            </label>
            <button type="button" onClick={() => void trim()} disabled={busy || end <= start} className={`${PRIMARY_BTN} ml-auto`}>
              <span>{busy ? 'Trimming...' : 'Trim video'}</span>
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="text-xs text-neutral-300">Trimmed clip ready</span>
          <a href={outUrl} download={file.name.replace(/\.[^.]+$/, '-trimmed.mp4')} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download trimmed video</span>
          </a>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------------- Video to GIF -- */

export function VideoToGifTool() {
  const [file, setFile] = useState<File | null>(null)
  const [fps, setFps] = useState(12)
  const [width, setWidth] = useState(480)
  const [start, setStart] = useState(0)
  const [duration, setDuration] = useState(8)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [outSize, setOutSize] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const convert = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const filters = `fps=${fps},scale=w='min(${width},iw)':h=-1:flags=lanczos,split[main][palette];[palette]palettegen[colors];[main][colors]paletteuse`
      const blob = await runFfmpegJob(file, 'output.gif', 'image/gif', () => [
        '-ss', String(start),
        '-t', String(duration),
        '-filter_complex', filters,
        '-an', '-loop', '0', '-f', 'gif',
      ])
      setOutSize(blob.size)
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create GIF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="video/*,.mp4,.mov,.webm,.mkv"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change video' : 'Choose video'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop a short clip here'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Start (s)</span>
            <input type="number" min={0} step={0.5} value={start} onChange={(e) => { setStart(Math.max(0, Number(e.target.value))); setOutUrl('') }} className={`${CONTROL} w-20`} />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>Length (s)</span>
            <input type="number" min={1} max={30} step={0.5} value={duration} onChange={(e) => { setDuration(Math.max(1, Math.min(30, Number(e.target.value)))); setOutUrl('') }} className={`${CONTROL} w-20`} />
          </label>
          <select aria-label="Frame rate" value={fps} onChange={(e) => { setFps(Number(e.target.value)); setOutUrl('') }} className={CONTROL}>
            <option value={10}>10 FPS</option>
            <option value={12}>12 FPS</option>
            <option value={15}>15 FPS</option>
            <option value={24}>24 FPS</option>
          </select>
          <select aria-label="Max width" value={width} onChange={(e) => { setWidth(Number(e.target.value)); setOutUrl('') }} className={CONTROL}>
            <option value={360}>360px wide</option>
            <option value={480}>480px wide</option>
            <option value={640}>640px wide</option>
            <option value={720}>720px wide</option>
          </select>
          <button type="button" onClick={() => void convert()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Rendering GIF...' : 'Create GIF'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <img src={outUrl} alt="Generated GIF preview" className="mx-auto max-h-64 rounded-lg border border-neutral-800" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-neutral-300">GIF ready ({formatBytes(outSize)})</span>
            <a href={outUrl} download={file.name.replace(/\.[^.]+$/, '.gif')} className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download GIF</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

/* --------------------------------------------------------- Extract Audio --- */

export function ExtractAudioTool() {
  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<'mp3' | 'wav' | 'm4a'>('mp3')
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [outSize, setOutSize] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const extract = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const codec = format === 'mp3' ? 'libmp3lame' : format === 'wav' ? 'pcm_s16le' : 'aac'
      const muxer = format === 'm4a' ? 'mp4' : format
      const mime = format === 'mp3' ? 'audio/mpeg' : format === 'wav' ? 'audio/wav' : 'audio/mp4'
      const blob = await runFfmpegJob(file, `audio.${format}`, mime, () => {
        const args = ['-map', '0:a:0', '-vn', '-c:a', codec]
        if (format !== 'wav') args.push('-b:a', '192k')
        args.push('-f', muxer)
        return args
      })
      setOutSize(blob.size)
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not extract audio from this video.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="video/*,.mp4,.mov,.webm,.mkv,.avi"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change video' : 'Choose video'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop a video to extract its audio track'}
        onFiles={(files) => { const f = files[0]; if (f) { setFile(f); setOutUrl(''); setError('') } }}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Audio format" value={format} onChange={(e) => { setFormat(e.target.value as 'mp3' | 'wav' | 'm4a'); setOutUrl('') }} className={CONTROL}>
            <option value="mp3">MP3 (192 kbps)</option>
            <option value="wav">WAV (Lossless)</option>
            <option value="m4a">M4A (AAC)</option>
          </select>
          <button type="button" onClick={() => void extract()} disabled={busy} className={`${PRIMARY_BTN} ml-auto`}>
            <span>{busy ? 'Extracting...' : 'Extract audio'}</span>
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <audio src={outUrl} controls className="w-full" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-neutral-300">Audio extracted ({formatBytes(outSize)})</span>
            <a href={outUrl} download={file.name.replace(/\.[^.]+$/, `.${format}`)} className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download {format.toUpperCase()}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------------- Trim Audio --- */

export function TrimAudioTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(15)
  const [fade, setFade] = useState(false)
  const [busy, setBusy] = useState(false)
  const [outUrl, setOutUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])
  useEffect(() => () => { if (outUrl) URL.revokeObjectURL(outUrl) }, [outUrl])

  const onFile = (f: File) => {
    setFile(f)
    setOutUrl('')
    setError('')
    setStart(0)
    setPreviewUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(f) })
  }

  const trim = async () => {
    if (!file || end <= start) return
    setBusy(true)
    setError('')
    try {
      const len = end - start
      const blob = await runFfmpegJob(file, 'trimmed.mp3', 'audio/mpeg', () => {
        const args = ['-ss', String(start), '-to', String(end), '-vn', '-c:a', 'libmp3lame', '-b:a', '192k']
        if (fade && len >= 2) {
          const fadeOutStart = Math.max(0, len - 1)
          args.push('-af', `afade=t=in:st=0:d=1,afade=t=out:st=${fadeOutStart}:d=1`)
        }
        args.push('-f', 'mp3')
        return args
      })
      setOutUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not trim audio.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac"
        disabled={busy}
        compact={Boolean(file)}
        label={file ? 'Change audio' : 'Choose audio'}
        hint={file ? `${file.name} (${formatBytes(file.size)})` : 'or drag and drop MP3, WAV, M4A, OGG, FLAC here'}
        onFiles={(files) => { const f = files[0]; if (f) onFile(f) }}
      />
      {previewUrl && (
        <div className="space-y-3">
          <audio
            src={previewUrl}
            controls
            onLoadedMetadata={(e) => {
              const d = Math.round(e.currentTarget.duration * 10) / 10 || 15
              setDuration(d)
              setEnd(d)
            }}
            className="w-full"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-neutral-400">
              <span>Start (s)</span>
              <input type="number" min={0} max={Math.max(0, end - 0.5)} step={0.5} value={start} onChange={(e) => { setStart(Math.max(0, Number(e.target.value))); setOutUrl('') }} className={`${CONTROL} w-20`} />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-neutral-400">
              <span>End (s)</span>
              <input type="number" min={start + 0.5} max={duration || undefined} step={0.5} value={end} onChange={(e) => { setEnd(Math.max(start + 0.5, Number(e.target.value))); setOutUrl('') }} className={`${CONTROL} w-20`} />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-neutral-300">
              <input type="checkbox" checked={fade} onChange={(e) => { setFade(e.target.checked); setOutUrl('') }} className="accent-brand-accent" />
              <span>1s fade in/out</span>
            </label>
            <button type="button" onClick={() => void trim()} disabled={busy || end <= start} className={`${PRIMARY_BTN} ml-auto`}>
              <span>{busy ? 'Trimming...' : 'Trim audio'}</span>
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
      {outUrl && file && (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <audio src={outUrl} controls className="w-full" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-neutral-300">Trimmed audio ready</span>
            <a href={outUrl} download={file.name.replace(/\.[^.]+$/, '-trimmed.mp3')} className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download MP3</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
