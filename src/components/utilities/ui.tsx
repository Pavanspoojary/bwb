import { useEffect, useState, type ReactNode } from 'react'

export const field =
  'w-full min-w-0 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus-visible:outline-brand-signal'
export const action =
  'inline-flex items-center justify-center rounded-lg bg-brand-accent px-4 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-hover disabled:opacity-50'
export const secondary =
  'rounded-lg border border-neutral-700 px-3 py-2 text-sm text-neutral-200 hover:border-neutral-400 disabled:opacity-40'
export const panel = 'grid min-w-0 gap-4 text-sm text-neutral-200'
export const columns = 'grid min-w-0 gap-3 sm:grid-cols-2'
export const output =
  'max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm'

export function Label({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5 text-sm">
      {title}
      {children}
    </label>
  )
}

export function Copy({ value }: { value: string }) {
  const [status, set] = useState('Copy')
  useEffect(() => set('Copy'), [value])
  return (
    <button
      className={secondary}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set('Copied')
        } catch {
          set('Select the result and copy manually')
        }
      }}
    >
      {status}
    </button>
  )
}

export function useUrl(blob?: Blob) {
  const [url, set] = useState('')
  useEffect(() => {
    if (!blob) {
      set('')
      return
    }
    const next = URL.createObjectURL(blob)
    set(next)
    return () => URL.revokeObjectURL(next)
  }, [blob])
  return url
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

export function Run({
  label,
  run,
  disabled = false,
}: {
  label: string
  run: () => Promise<void>
  disabled?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <div className="grid justify-items-start gap-2">
      <button
        className={action}
        disabled={disabled || busy}
        onClick={async () => {
          setBusy(true)
          setError('')
          try {
            await run()
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Unable to process this file.')
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? 'Working…' : label}
      </button>
      {error && (
        <p role="alert" className="text-rose-400">
          {error}
        </p>
      )}
    </div>
  )
}
