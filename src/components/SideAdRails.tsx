import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { AD_PRICE_MONTHLY_USD, emptyPublicSlots, withSponsorUtm, type AdSlotId, type PublicAdSlot } from '../lib/ads'
import { AdCheckoutModal } from './AdCheckoutModal'

function AdCard({
  slot,
  onSelect,
}: {
  slot: PublicAdSlot
  onSelect: (slotId: AdSlotId) => void
}) {
  const [imgBroken, setImgBroken] = useState(false)

  useEffect(() => {
    setImgBroken(false)
  }, [slot.iconUrl])

  if (slot.status === 'active' && slot.targetUrl && slot.title) {
    const showImg = Boolean(slot.iconUrl) && !imgBroken
    return (
      <a
        href={withSponsorUtm(slot.targetUrl, slot.id)}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="group flex h-[144px] flex-col items-center justify-center rounded-xl border border-neutral-800/80 bg-[#0b0b0d] px-2.5 text-center transition-colors duration-150 hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-600 xl:h-[168px] xl:px-4"
      >
        {showImg ? (
          <img
            src={slot.iconUrl!}
            alt=""
            loading="lazy"
            onError={() => setImgBroken(true)}
            className="size-8 shrink-0 rounded-lg border border-neutral-800/80 bg-neutral-900/50 object-cover xl:size-9"
          />
        ) : (
          <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-neutral-800/80 bg-neutral-900/40 text-xs font-semibold tracking-tight text-neutral-300 xl:size-9 xl:text-[13px]">
            {slot.title.slice(0, 1).toUpperCase()}
          </div>
        )}
        <span className="mt-2 max-w-full truncate text-[13px] font-semibold tracking-[-0.015em] text-neutral-100 xl:mt-2.5 xl:text-[14px]">
          {slot.title}
        </span>
        {slot.tagline && (
          <p className="mt-1 line-clamp-2 max-w-full text-[10.5px] leading-[1.35] text-neutral-400 xl:text-[11.5px] xl:leading-[1.4]">
            {slot.tagline}
          </p>
        )}
        <span className="mt-2 inline-flex items-center gap-1 text-[8px] font-medium uppercase tracking-[0.18em] text-neutral-600 transition-colors group-hover:text-neutral-400 xl:mt-2.5 xl:text-[8.5px]">
          Sponsored <ExternalLink className="size-2.5" aria-hidden="true" />
        </span>
      </a>
    )
  }

  if (slot.status === 'pending') {
    return (
      <div className="flex h-[144px] flex-col items-center justify-center rounded-xl border border-dashed border-neutral-800/50 bg-transparent px-2.5 text-center xl:h-[168px] xl:px-4">
        <span className="text-[9px] font-medium uppercase tracking-[0.22em] text-neutral-600 xl:text-[9.5px]">
          Reserved
        </span>
        <span className="mt-1.5 text-[10.5px] text-neutral-700 xl:text-[11px]">Checkout in progress</span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(slot.id)}
      className="group flex h-[144px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-800/70 bg-transparent px-2.5 text-center transition-colors duration-150 hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-600 xl:h-[168px] xl:px-4"
    >
      <span className="text-[9px] font-medium uppercase tracking-[0.22em] text-neutral-500 transition-colors group-hover:text-neutral-300 xl:text-[9.5px]">
        Advertise
      </span>
      <span className="mt-1.5 text-[10.5px] font-medium text-neutral-400 transition-colors group-hover:text-neutral-200 xl:text-[11px]">
        ${AD_PRICE_MONTHLY_USD}/mo
      </span>
      <span className="mt-1 text-[9.5px] text-neutral-600 transition-colors group-hover:text-neutral-400 xl:text-[10px]">
        100k+ views/wk
      </span>
    </button>
  )
}

function AdRail({
  side,
  slots,
  onSelect,
}: {
  side: 'left' | 'right'
  slots: readonly PublicAdSlot[]
  onSelect: (slotId: AdSlotId) => void
}) {
  return (
    <aside
      aria-label={`${side === 'left' ? 'Left' : 'Right'} advertisement rail`}
      className={`fixed top-1/2 z-20 hidden w-[124px] -translate-y-1/2 flex-col gap-2.5 lg:flex xl:w-[160px] xl:gap-3 2xl:w-[192px] ${
        side === 'left' ? 'left-2.5 xl:left-3 2xl:left-6' : 'right-2.5 xl:right-3 2xl:right-6'
      }`}
    >
      {slots.map((slot) => (
        <AdCard key={slot.id} slot={slot} onSelect={onSelect} />
      ))}
    </aside>
  )
}

type ConfirmResult = { ok: boolean; released?: boolean; slot?: PublicAdSlot; error?: string }
let inFlightConfirm: Promise<ConfirmResult> | null = null
let inFlightRelease: Promise<{ released?: boolean; activated?: boolean; slot?: PublicAdSlot } | null> | null = null

function readPendingDraft(): Record<string, unknown> {
  try {
    const raw = window.sessionStorage.getItem('bwb_pending_ad')
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function clearPendingDraft() {
  try {
    window.sessionStorage.removeItem('bwb_pending_ad')
  } catch {
    // Ignore
  }
}

export function SideAdRails() {
  const [slots, setSlots] = useState<PublicAdSlot[]>(() => emptyPublicSlots())
  const [selectedSlot, setSelectedSlot] = useState<AdSlotId | null>(null)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 6000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    let active = true

    const loadSlots = () =>
      fetch('/api/ads/slots', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { slots?: PublicAdSlot[] } | null) => {
          if (active && Array.isArray(data?.slots) && data.slots.length === 6) {
            setSlots(data.slots)
          }
        })
        .catch(() => undefined)

    const releaseAbandonedDraft = () => {
      const draft = readPendingDraft()
      const slotId = typeof draft.slotId === 'string' ? draft.slotId : ''
      const sessionId = typeof draft.sessionId === 'string' ? draft.sessionId : ''
      if (!slotId) return
      if (!inFlightRelease) {
        inFlightRelease = fetch('/api/ads/release', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slotId,
            sessionId,
            title: draft.title,
            tagline: draft.tagline,
            targetUrl: draft.targetUrl,
            iconUrl: draft.iconUrl,
          }),
        })
          .then((r) => (r.ok ? (r.json() as Promise<{ released?: boolean; activated?: boolean; slot?: PublicAdSlot }>) : null))
          .catch(() => null)
      }
      void inFlightRelease.then((res) => {
        clearPendingDraft()
        inFlightRelease = null
        if (!active) return
        if (res?.slot) {
          setSlots((prev) => prev.map((s) => (s.id === res.slot!.id ? res.slot! : s)))
          if (res.activated) {
            setNotice({ kind: 'ok', text: 'Your sponsored spot is now live.' })
          }
        } else {
          void loadSlots()
        }
      })
    }

    const params = new URLSearchParams(window.location.search)
    const adResult = params.get('ad')
    const urlStatus = (params.get('status') || '').toLowerCase()

    if (adResult === 'success') {
      const slotParam = params.get('slot')
      const paymentId = params.get('payment_id')
      const sessionIdParam = params.get('session_id')
      const draft = readPendingDraft()
      const slotId = slotParam || (typeof draft.slotId === 'string' ? draft.slotId : '')
      const sessionId = sessionIdParam || (typeof draft.sessionId === 'string' ? draft.sessionId : '')

      if (slotId && (urlStatus === 'failed' || urlStatus === 'cancelled' || urlStatus === 'canceled')) {
        fetch('/api/ads/release', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slotId, sessionId }),
        })
          .then((r) => (r.ok ? (r.json() as Promise<{ slot?: PublicAdSlot }>) : null))
          .then((res) => {
            clearPendingDraft()
            if (!active) return
            if (res?.slot) {
              setSlots((prev) => prev.map((s) => (s.id === res.slot!.id ? res.slot! : s)))
            } else {
              void loadSlots()
            }
            setNotice({ kind: 'err', text: 'Checkout cancelled — ad spot released.' })
          })
          .catch(() => void loadSlots())

        for (const key of ['ad', 'slot', 'payment_id', 'session_id', 'status']) params.delete(key)
        const nextSearch = params.toString()
        window.history.replaceState(null, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`)
      } else if (slotId && (sessionId || paymentId)) {
        if (!inFlightConfirm) {
          inFlightConfirm = fetch('/api/ads/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slotId,
              title: draft.title,
              tagline: draft.tagline,
              targetUrl: draft.targetUrl,
              iconUrl: draft.iconUrl,
              sessionId,
              paymentId,
            }),
          })
            .then(async (res) => {
              const body = (await res.json()) as { released?: boolean; slot?: PublicAdSlot; error?: string }
              return { ok: res.ok, released: body.released, slot: body.slot, error: body.error }
            })
            .catch(() => ({ ok: false, error: 'Could not confirm ad placement. Refresh to check status.' }))
        }

        void loadSlots()

        inFlightConfirm.then((result) => {
          if (!active) return
          if (result.ok && result.slot) {
            setSlots((prev) => prev.map((s) => (s.id === result.slot!.id ? result.slot! : s)))
            clearPendingDraft()
            setNotice({ kind: 'ok', text: 'Your sponsored spot is now live.' })
          } else {
            if (result.released && result.slot) {
              setSlots((prev) => prev.map((s) => (s.id === result.slot!.id ? result.slot! : s)))
              clearPendingDraft()
            } else {
              void loadSlots()
            }
            setNotice({ kind: 'err', text: result.error || 'Payment received, but ad activation needs retry.' })
          }
          for (const key of ['ad', 'slot', 'payment_id', 'session_id', 'status']) {
            params.delete(key)
          }
          const nextSearch = params.toString()
          const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
          window.history.replaceState(null, '', cleanUrl)
          inFlightConfirm = null
        })
      } else {
        void loadSlots()
      }
    } else {
      const draft = readPendingDraft()
      if (draft.slotId) {
        releaseAbandonedDraft()
      }
      void loadSlots()
    }

    function onPageShow(e: PageTransitionEvent) {
      if (!e.persisted) return
      const draft = readPendingDraft()
      if (draft.slotId && new URLSearchParams(window.location.search).get('ad') !== 'success') {
        releaseAbandonedDraft()
      } else {
        void loadSlots()
      }
    }

    window.addEventListener('pageshow', onPageShow)
    return () => {
      active = false
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])

  const leftSlots = slots.filter((s) => s.id.startsWith('left-'))
  const rightSlots = slots.filter((s) => s.id.startsWith('right-'))

  return (
    <>
      <AdRail side="left" slots={leftSlots} onSelect={setSelectedSlot} />
      <AdRail side="right" slots={rightSlots} onSelect={setSelectedSlot} />
      {notice && (
        <div
          role="status"
          className={`fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border px-4 py-2 text-xs shadow-lg backdrop-blur-md ${
            notice.kind === 'ok'
              ? 'border-neutral-700 bg-neutral-950/90 text-neutral-100'
              : 'border-red-900/70 bg-red-950/90 text-red-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-neutral-400 hover:text-white"
            aria-label="Dismiss notice"
          >
            ×
          </button>
        </div>
      )}
      <AdCheckoutModal slotId={selectedSlot} onClose={() => setSelectedSlot(null)} />
    </>
  )
}
