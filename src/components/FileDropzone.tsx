import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'

interface FileDropzoneProps {
  accept?: string
  multiple?: boolean
  disabled?: boolean
  label: string
  hint?: string
  compact?: boolean
  onFiles: (files: FileList) => void
}

export function BatchDropCallout({ text = 'Drop multiple files at once' }: { text?: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none -mb-2 flex select-none items-end justify-end pr-4 sm:pr-10"
    >
      <div className="flex flex-col items-center">
        <span
          className="mb-1 -rotate-2 text-sm leading-none tracking-wide text-neutral-400"
          style={{ fontFamily: "'Architects Daughter', 'Plus Jakarta Sans', sans-serif" }}
        >
          {text}
        </span>
        <svg viewBox="0 0 42 42" fill="none" className="-mt-0.5 mr-4 size-9 text-neutral-400/80">
          <path
            d="M12 4 C 26 8, 32 20, 26 36"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M20 31 L26 37 L32 31"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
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

  const openPicker = () => {
    if (!disabled) inputRef.current?.click()
  }

  return (
    <div>
      {!compact && multiple && <BatchDropCallout />}
      <div className="rounded-2xl border border-neutral-800/90 bg-neutral-950/90 p-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-label={label}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            openPicker()
          }
        }}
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
        className={`cursor-pointer rounded-xl border border-dashed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
          dragging
            ? 'border-brand-signal bg-brand-accent/10'
            : 'border-neutral-700/70 bg-neutral-900/20 hover:border-neutral-600 hover:bg-neutral-900/35'
        } ${disabled ? 'pointer-events-none opacity-50' : ''} ${
          compact
            ? 'flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left'
            : 'flex min-h-[196px] flex-col items-center justify-center px-6 py-8 text-center'
        }`}
      >
        {compact ? (
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-300">
              <Upload className="size-4" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-neutral-200">
                {dragging ? 'Release to add' : `Drop ${multiple ? 'files' : 'file'} here or `}
                {!dragging && (
                  <span className="font-medium text-neutral-100 underline underline-offset-4 decoration-neutral-400">
                    {label}
                  </span>
                )}
              </p>
              {hint && <p className="truncate text-xs text-neutral-500">{hint}</p>}
            </div>
          </div>
        ) : (
          <>
            <span className="mb-4 grid size-11 place-items-center rounded-xl border border-neutral-800 bg-neutral-900/90 text-neutral-300">
              <Upload className="size-4.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="text-sm text-neutral-200 sm:text-[15px]">
              {dragging ? (
                'Release to add files'
              ) : (
                <>
                  {`Drop ${multiple ? 'files' : 'file'} here or `}
                  <span className="font-medium text-neutral-100 underline underline-offset-4 decoration-neutral-400">
                    {label}
                  </span>
                </>
              )}
            </p>
            <p className="mt-1.5 text-xs text-neutral-500">
              {hint ?? '100% client-side · Zero uploads'}
            </p>
          </>
        )}
      </div>
      </div>
    </div>
  )
}
