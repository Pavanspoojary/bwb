import { useEffect, useRef, useState } from 'react'
import { Check, CheckCircle2, Copy, Download, Lock, Unlock, Upload, XCircle } from 'lucide-react'
import {
  computeChecksums,
  decryptFileWithPassword,
  encryptFileWithPassword,
  inspectImageMetadata,
  type ChecksumResult,
  type MetadataEntry,
} from '../../lib/privacy-tools/crypto-exif'
import { canvasToBlob, loadImage } from '../../lib/id-tools/image-engine'
import { formatBytes } from '../../lib/converters/images'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'

export function ImageMetadataViewer() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [entries, setEntries] = useState<MetadataEntry[] | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const inspect = async (file: File) => {
    const list = await inspectImageMetadata(file)
    setEntries(list)
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void inspect(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-400">Inspect embedded EXIF camera tags, software, timestamps, GPS flags, and PNG text chunks.</p>
        <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>Inspect Image</span>
        </button>
      </div>

      {entries && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[140px_1fr]">
          {preview && <img src={preview} alt="Inspected image" className="h-32 w-full rounded-lg border border-neutral-800 object-cover" />}
          <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950 text-xs">
            {entries.map((entry, idx) => (
              <div key={`${entry.tag}-${idx}`} className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <span className="font-mono text-neutral-400">{entry.tag}</span>
                <span className="truncate font-mono text-neutral-100">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function ImageMetadataRemover() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg')
  const [result, setResult] = useState<{ name: string; origSize: number; outSize: number; strippedTags: number; url: string } | null>(null)

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url)
    }
  }, [result])

  const stripMetadata = async (file: File) => {
    const meta = await inspectImageMetadata(file)
    const img = await loadImage(file)
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(img, 0, 0)
    const blob = await canvasToBlob(canvas, format, 0.94)
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'
    const base = file.name.replace(/\.[^.]+$/, '')
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url)
      return {
        name: `${base}-clean.${ext}`,
        origSize: file.size,
        outSize: blob.size,
        strippedTags: Math.max(0, meta.length - 3),
        url: URL.createObjectURL(blob),
      }
    })
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void stripMetadata(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select aria-label="Clean output format" value={format} onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')} className={CONTROL}>
          <option value="image/jpeg">JPG (Clean EXIF)</option>
          <option value="image/png">PNG (Clean Chunks)</option>
          <option value="image/webp">WebP (Clean)</option>
        </select>
        <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>Select Image to Scrub</span>
        </button>
      </div>

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <div>
            <p className="text-sm font-semibold text-neutral-100">{result.name}</p>
            <p className="font-mono text-xs text-neutral-400">
              {formatBytes(result.origSize)} to {formatBytes(result.outSize)} · {result.strippedTags} EXIF/text tags stripped
            </p>
          </div>
          <a href={result.url} download={result.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download Clean Image</span>
          </a>
        </div>
      )}
    </div>
  )
}

export function FileEncryptionTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt')
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [output, setOutput] = useState<{ url: string; name: string; size: number } | null>(null)

  useEffect(() => {
    return () => {
      if (output) URL.revokeObjectURL(output.url)
    }
  }, [output])

  const runCrypto = async () => {
    if (!file) return
    setError(null)
    setBusy(true)
    try {
      if (mode === 'encrypt') {
        const blob = await encryptFileWithPassword(file, password)
        setOutput((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { url: URL.createObjectURL(blob), name: `${file.name}.bwbenc`, size: blob.size }
        })
      } else {
        const res = await decryptFileWithPassword(file, password)
        setOutput((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { url: URL.createObjectURL(res.blob), name: res.filename, size: res.blob.size }
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setMode('encrypt'); setOutput(null); setError(null) }}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${mode === 'encrypt' ? 'bg-brand-accent font-semibold text-brand-ink' : 'border border-neutral-800 bg-neutral-950 text-neutral-300'}`}
        >
          <Lock className="size-3.5" aria-hidden="true" />
          Encrypt (.bwbenc)
        </button>
        <button
          type="button"
          onClick={() => { setMode('decrypt'); setOutput(null); setError(null) }}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${mode === 'decrypt' ? 'bg-brand-accent font-semibold text-brand-ink' : 'border border-neutral-800 bg-neutral-950 text-neutral-300'}`}
        >
          <Unlock className="size-3.5" aria-hidden="true" />
          Decrypt (.bwbenc)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => inputRef.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-4 text-xs font-medium text-neutral-200 hover:border-brand-accent/60">
          <Upload className="size-4 text-brand-signal" aria-hidden="true" />
          <span className="truncate">{file ? `${file.name} (${formatBytes(file.size)})` : 'Choose any file'}</span>
        </button>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter encryption password"
          aria-label="Encryption password"
          className={`${CONTROL} h-full`}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-neutral-400">AES-256-GCM · PBKDF2-SHA256 (250k iterations) via Web Crypto.</span>
        <button type="button" disabled={!file || !password || busy} onClick={() => void runCrypto()} className={PRIMARY_BTN}>
          {busy ? 'Working...' : mode === 'encrypt' ? 'Encrypt File' : 'Decrypt File'}
        </button>
      </div>

      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}

      {output && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <span className="font-mono text-xs text-neutral-200">{output.name} ({formatBytes(output.size)})</span>
          <a href={output.url} download={output.name} className={PRIMARY_BTN}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download</span>
          </a>
        </div>
      )}
    </div>
  )
}

export function ChecksumVerifier() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null)
  const [hashes, setHashes] = useState<ChecksumResult | null>(null)
  const [expected, setExpected] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const runHash = async (file: File) => {
    setFileInfo({ name: file.name, size: file.size })
    const res = await computeChecksums(file)
    setHashes(res)
  }

  const copy = async (key: string, val: string) => {
    await navigator.clipboard.writeText(val)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1200)
  }

  const cleanExpected = expected.trim().toLowerCase()
  const matchedAlgo =
    hashes && cleanExpected
      ? (Object.entries(hashes).find(([, v]) => v === cleanExpected)?.[0]?.toUpperCase() ?? null)
      : null

  return (
    <div className="space-y-4">
      <input ref={inputRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void runHash(f); e.target.value = '' }} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-neutral-400">
          {fileInfo ? `${fileInfo.name} (${formatBytes(fileInfo.size)})` : 'Compute SHA-256, SHA-384, SHA-512, and SHA-1 digests locally.'}
        </span>
        <button type="button" onClick={() => inputRef.current?.click()} className={PRIMARY_BTN}>
          <Upload className="size-3.5" aria-hidden="true" />
          <span>Select File</span>
        </button>
      </div>

      {hashes && (
        <>
          <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950 text-xs font-mono">
            {(
              [
                ['SHA-256', hashes.sha256],
                ['SHA-384', hashes.sha384],
                ['SHA-512', hashes.sha512],
                ['SHA-1', hashes.sha1],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="w-16 shrink-0 text-neutral-400">{label}</span>
                <span className="truncate text-neutral-100">{value}</span>
                <button
                  type="button"
                  onClick={() => void copy(label, value)}
                  className="inline-flex items-center gap-1 rounded border border-neutral-800 px-2 py-1 text-[11px] text-neutral-300 hover:border-neutral-700"
                >
                  {copiedKey === label ? <Check className="size-3 text-brand-signal" /> : <Copy className="size-3" />}
                  <span>{copiedKey === label ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <input
              type="text"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="Paste expected SHA-256 / SHA-512 / SHA-1 checksum to verify..."
              aria-label="Expected checksum"
              className={`${CONTROL} w-full font-mono`}
            />
            {cleanExpected && (
              <p className={`flex items-center gap-2 text-xs font-mono ${matchedAlgo ? 'text-emerald-300' : 'text-red-300'}`}>
                {matchedAlgo ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                <span>{matchedAlgo ? `Verified match (${matchedAlgo})` : 'Checksum mismatch'}</span>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
