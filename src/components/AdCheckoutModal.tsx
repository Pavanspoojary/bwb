import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink, ImagePlus, LoaderCircle, Trash2, X } from 'lucide-react'
import { AD_PRICE_MONTHLY_USD, sanitizeAdInput, type AdSlotId } from '../lib/ads'

interface AdCheckoutModalProps {
  slotId: AdSlotId | null
  onClose: () => void
}

const INPUT = 'w-full rounded-xl border border-neutral-800/80 bg-[#070709] px-3.5 py-2.5 text-[13.5px] text-neutral-100 placeholder:text-neutral-600 transition-colors focus:border-neutral-600 focus:outline-none'

async function resizeLogoToDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not read image file.'))
      el.src = url
    })
    const size = 96
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable.')
    const minSide = Math.min(img.naturalWidth || size, img.naturalHeight || size)
    const sx = ((img.naturalWidth || size) - minSide) / 2
    const sy = ((img.naturalHeight || size) - minSide) / 2
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
    const webp = canvas.toDataURL('image/webp', 0.85)
    if (webp.startsWith('data:image/webp') && webp.length <= 40_000) return webp
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function AdCheckoutModal({ slotId, onClose }: AdCheckoutModalProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [tagline, setTagline] = useState('')
  const [targetUrl, setTargetUrl] = useState('')
  const [iconUrl, setIconUrl] = useState('')
  const [logoBusy, setLogoBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slotId) return
    setError('')
    setBusy(false)
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) onClose()
    }
    function onPageShow(e: PageTransitionEvent) {
      if (e.persisted) setBusy(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [slotId, busy, onClose])

  if (!slotId) return null

  const isDataLogo = iconUrl.startsWith('data:image/')

  async function handleLogoFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please pick a PNG, JPG, WebP, or SVG logo.')
      return
    }
    setError('')
    setLogoBusy(true)
    try {
      const dataUrl = await resizeLogoToDataUrl(file)
      if (dataUrl.length > 45_000) {
        setError('Logo image is too detailed. Try a simpler icon or paste an https:// URL.')
      } else {
        setIconUrl(dataUrl)
      }
    } catch {
      setError('Could not process that logo image.')
    } finally {
      setLogoBusy(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy || logoBusy || !slotId) return
    setError('')

    const normalizedUrl = targetUrl.trim() && !/^https?:\/\//i.test(targetUrl.trim())
      ? `https://${targetUrl.trim()}`
      : targetUrl.trim()

    const checked = sanitizeAdInput({
      slotId,
      title,
      tagline,
      targetUrl: normalizedUrl,
      iconUrl,
    })
    if (!checked.ok) {
      setError(checked.error)
      return
    }

    setBusy(true)
    try {
      const res = await fetch('/api/ads/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...checked.value, returnPath: window.location.pathname }),
      })
      const data = (await res.json()) as { checkoutUrl?: string; sessionId?: string | null; error?: string }
      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || 'Could not start checkout. Try again.')
        setBusy(false)
        return
      }
      try {
        window.sessionStorage.setItem(
          'bwb_pending_ad',
          JSON.stringify({ ...checked.value, sessionId: data.sessionId ?? null }),
        )
      } catch {
        // Ignore storage errors (private browsing)
      }
      window.location.assign(data.checkoutUrl)
    } catch {
      setError('Could not reach checkout server. Try again.')
      setBusy(false)
    }
  }

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-checkout-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="bwb-faq-swap max-h-[92dvh] w-full max-w-[420px] overflow-y-auto rounded-2xl border border-neutral-800/80 bg-[#0b0b0d] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="ad-checkout-title" className="text-[15.5px] font-semibold tracking-[-0.015em] text-neutral-100">
              Sponsor builtwhilebroke
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              ${AD_PRICE_MONTHLY_USD}/mo · Live across 9,000+ pages
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="grid size-7 shrink-0 place-items-center rounded-full border border-neutral-800/80 bg-transparent text-neutral-500 transition-colors hover:border-neutral-700 hover:text-neutral-200 disabled:opacity-50"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="ad-brand-input" className="block text-[11.5px] font-medium text-neutral-400">
              Brand
            </label>
            <input
              id="ad-brand-input"
              maxLength={32}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Acme Studio"
              className={INPUT}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-tagline-input" className="block text-[11.5px] font-medium text-neutral-400">
              Tagline
            </label>
            <input
              id="ad-tagline-input"
              maxLength={64}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Ship faster with local-first tools."
              className={INPUT}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-url-input" className="block text-[11.5px] font-medium text-neutral-400">
              Destination URL
            </label>
            <input
              id="ad-url-input"
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://yourproduct.com"
              className={INPUT}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11.5px] font-medium text-neutral-400">Logo (optional)</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                void handleLogoFile(e.currentTarget.files?.[0])
                e.currentTarget.value = ''
              }}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={logoBusy || busy}
                onClick={() => fileRef.current?.click()}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-neutral-800/80 bg-[#070709] px-3 py-2.5 text-xs font-medium text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100 disabled:opacity-50"
              >
                {logoBusy ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-3.5" aria-hidden="true" />}
                <span>Upload</span>
              </button>
              {isDataLogo ? (
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-neutral-800/80 bg-[#070709] px-3 py-1.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <img src={iconUrl} alt="" className="size-6 shrink-0 rounded-md object-cover" />
                    <span className="truncate text-xs text-neutral-300">Logo ready</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIconUrl('')}
                    aria-label="Remove uploaded logo"
                    className="rounded p-1 text-neutral-500 transition-colors hover:text-red-400"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <input
                  type="url"
                  aria-label="Or paste logo URL"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="or paste https://.../logo.png"
                  className={INPUT}
                />
              )}
            </div>
          </div>

          <div className="pt-1">
            <p className="mb-2 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-600">
              Preview
            </p>
            <div className="mx-auto flex h-[156px] w-[172px] flex-col items-center justify-center rounded-xl border border-neutral-800/80 bg-[#070709] px-4 text-center">
              {iconUrl.trim() ? (
                <img
                  src={iconUrl.trim()}
                  alt=""
                  className="size-9 shrink-0 rounded-lg border border-neutral-800/80 bg-neutral-900/50 object-cover"
                />
              ) : (
                <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-neutral-800/80 bg-neutral-900/40 text-[13px] font-semibold tracking-tight text-neutral-400">
                  {(title.trim()[0] || 'A').toUpperCase()}
                </div>
              )}
              <span className="mt-2.5 max-w-full truncate text-[14px] font-semibold tracking-[-0.015em] text-neutral-100">
                {title.trim() || 'Your Brand'}
              </span>
              <p className="mt-1 line-clamp-2 max-w-full text-[11.5px] leading-[1.4] text-neutral-400">
                {tagline.trim() || 'Short description appears here.'}
              </p>
              <span className="mt-2.5 inline-flex items-center gap-1 text-[8.5px] font-medium uppercase tracking-[0.18em] text-neutral-600">
                Sponsored <ExternalLink className="size-2.5" aria-hidden="true" />
              </span>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={busy || logoBusy}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-neutral-100 px-4 py-2.5 text-[13.5px] font-semibold text-neutral-950 transition-colors hover:bg-white disabled:opacity-60"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              <span>{busy ? 'Opening checkout…' : `Pay $${AD_PRICE_MONTHLY_USD}/mo · Go live`}</span>
            </button>
            <p className="mt-2 text-center text-[11px] text-neutral-600">
              Cancel anytime via Dodo receipt email
            </p>
          </div>
        </form>
      </div>
    </div>
  )

  return typeof document === 'undefined' ? modal : createPortal(modal, document.body)
}
