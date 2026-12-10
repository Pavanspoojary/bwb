import { useRef, useState } from 'react'
import { FolderOpen, Upload } from 'lucide-react'

interface FileDropzoneProps {
  accept?: string
  multiple?: boolean
  disabled?: boolean
  label: string
  hint?: string
  compact?: boolean
  onFiles: (files: FileList) => void
}

export function FileDropzone({
  accept,
  multiple = false,
  disabled = false,
  label,
  hint,
  compact = false,
  onFiles,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return
    onFiles(files)
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled && !dragging) setDragging(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false)
        }
      }}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        handleFiles(e.dataTransfer.files)
      }}
      className={`rounded-2xl border border-dashed transition-colors ${
        dragging
          ? 'border-brand-signal bg-brand-accent/10'
          : 'border-neutral-700 bg-neutral-950/50'
      } ${
        compact
          ? 'flex flex-wrap items-center justify-between gap-3 px-4 py-3'
          : 'flex min-h-[196px] flex-col items-center justify-center p-6 text-center'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files)
          e.target.value = ''
        }}
      />

      {compact ? (
        <>
          <div className="flex items-center gap-2.5 text-xs text-neutral-400">
            <Upload className="size-4 shrink-0 text-brand-signal" aria-hidden="true" />
            <span>{dragging ? 'Release to add' : hint ?? 'Drop another file here'}</span>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-100 transition-colors hover:border-neutral-600 hover:bg-neutral-800 disabled:opacity-50"
          >
            <FolderOpen className="size-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        </>
      ) : (
        <>
          <span className="mb-4 grid size-11 place-items-center rounded-xl border border-neutral-700/80 bg-neutral-900 text-brand-signal">
            <Upload className="size-5" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-accent px-5 py-2.5 text-sm font-semibold text-brand-ink shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal disabled:opacity-50"
          >
            <FolderOpen className="size-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
          <p className="mt-3 text-xs text-neutral-400 sm:text-sm">
            {dragging ? 'Release to add your files' : hint ?? 'or drag and drop here'}
          </p>
        </>
      )}
    </div>
  )
}
