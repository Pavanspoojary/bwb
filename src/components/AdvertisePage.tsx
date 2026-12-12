import { useEffect, useState } from 'react'
import { ArrowUpRight, CheckCircle2, ExternalLink, LockKeyhole } from 'lucide-react'
import { Link } from '../lib/seo/router'
import type { Page } from '../lib/seo/pages'
import { AD_PRICE_MONTHLY_USD, emptyPublicSlots, isValidSlotId, withSponsorUtm, type AdSlotId, type PublicAdSlot } from '../lib/ads'
import { AdCheckoutModal } from './AdCheckoutModal'
import { FaqPillCloud } from './FaqPillCloud'

const POSITION_LABELS: Record<string, string> = {
  '1': 'Top',
  '2': 'Middle',
  '3': 'Bottom',
}

function slotPositionLabel(id: AdSlotId): string {
  const [side, num] = id.split('-')
  return `${side === 'left' ? 'Left' : 'Right'} · ${POSITION_LABELS[num] ?? `Spot ${num}`}`
}

function SlotCard({
  slot,
  highlighted,
  onSelect,
  onInspect,
}: {
  slot: PublicAdSlot
  highlighted: boolean
  onSelect: (slotId: AdSlotId) => void
  onInspect: (slotId: AdSlotId) => void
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
        onMouseEnter={() => onInspect(slot.id)}
        onFocus={() => onInspect(slot.id)}
        className="group flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 transition-[border-color,background-color] duration-150 hover:border-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
            {slotPositionLabel(slot.id)}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-400">
            Live <ExternalLink className="size-2.5" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-2.5">
          {showImg ? (
            <img
              src={slot.iconUrl!}
              alt=""
              loading="lazy"
              onError={() => setImgBroken(true)}
              className="size-8 shrink-0 rounded-lg border border-neutral-800 object-cover"
            />
          ) : (
            <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-neutral-800 bg-neutral-900 text-xs font-semibold text-neutral-200">
              {slot.title.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-neutral-100">{slot.title}</p>
            {slot.tagline && <p className="line-clamp-1 text-xs text-neutral-400">{slot.tagline}</p>}
          </div>
        </div>
      </a>
    )
  }

  if (slot.status === 'pending') {
    return (
      <div
        onMouseEnter={() => onInspect(slot.id)}
        className="flex flex-col justify-between rounded-xl border border-dashed border-neutral-800 bg-neutral-950/50 p-3.5"
      >
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
          {slotPositionLabel(slot.id)}
        </span>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-neutral-300">Reserved</span>
          <span className="text-[11px] text-neutral-400">In checkout</span>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(slot.id)}
      onMouseEnter={() => onInspect(slot.id)}
      onFocus={() => onInspect(slot.id)}
      className={`group flex w-full cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
        highlighted
          ? 'border-neutral-600 bg-neutral-950'
          : 'border-dashed border-neutral-800 bg-neutral-950/70 hover:border-neutral-600 hover:bg-neutral-950'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
          {slotPositionLabel(slot.id)}
        </span>
        <ArrowUpRight className="size-3.5 text-neutral-400 transition-colors duration-150 group-hover:text-neutral-100" aria-hidden="true" />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-neutral-100">Available</span>
        <span className="text-xs font-medium text-brand-signal">${AD_PRICE_MONTHLY_USD}/mo</span>
      </div>
    </button>
  )
}

function RailPreviewMini({
  slots,
  inspectedId,
  onInspect,
  onSelect,
}: {
  slots: readonly PublicAdSlot[]
  inspectedId: AdSlotId
  onInspect: (slotId: AdSlotId) => void
  onSelect: (slotId: AdSlotId) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {slots.map((slot) => {
        const isInspected = slot.id === inspectedId
        const isActive = slot.status === 'active'
        const isPending = slot.status === 'pending'
        return (
          <button
            key={slot.id}
            type="button"
            onMouseEnter={() => onInspect(slot.id)}
            onFocus={() => onInspect(slot.id)}
            onClick={() => {
              onInspect(slot.id)
              if (slot.status === 'available') onSelect(slot.id)
            }}
            aria-label={`Inspect ${slotPositionLabel(slot.id)}`}
            className={`h-8 w-full cursor-pointer rounded-md border px-1.5 text-[10px] font-medium transition-[border-color,background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal ${
              isInspected
                ? 'border-brand-signal bg-neutral-900 text-neutral-100'
                : isActive
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : isPending
                    ? 'border-neutral-800 bg-neutral-900/40 text-neutral-500'
                    : 'border-dashed border-neutral-800 bg-transparent text-neutral-400 hover:border-neutral-600 hover:text-neutral-200'
            }`}
          >
            {isActive ? 'Live' : isPending ? 'Held' : POSITION_LABELS[slot.id.split('-')[1]]}
          </button>
        )
      })}
    </div>
  )
}

export function AdvertisePage({ page }: { page: Page }) {
  const [slots, setSlots] = useState<PublicAdSlot[]>(() => emptyPublicSlots())
  const [slotsLoaded, setSlotsLoaded] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AdSlotId | null>(() => {
    if (typeof window === 'undefined') return null
    const q = new URLSearchParams(window.location.search).get('slot')
    return isValidSlotId(q) ? q : null
  })
  const [inspectedSlotId, setInspectedSlotId] = useState<AdSlotId>('left-1')

  useEffect(() => {
    let active = true
    fetch('/api/ads/slots', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { slots?: PublicAdSlot[] } | null) => {
        if (!active) return
        if (Array.isArray(data?.slots) && data.slots.length === 6) {
          setSlots(data.slots)
          const firstOpen = data.slots.find((s) => s.status === 'available')
          if (firstOpen) setInspectedSlotId(firstOpen.id)
        }
        setSlotsLoaded(true)
      })
      .catch(() => {
        if (active) setSlotsLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  const leftSlots = slots.filter((s) => s.id.startsWith('left-'))
  const rightSlots = slots.filter((s) => s.id.startsWith('right-'))
  const availableSlots = slots.filter((s) => s.status === 'available')
  const availableCount = availableSlots.length
  const firstAvailable = availableSlots[0] ?? null
  const inspectedSlot = slots.find((s) => s.id === inspectedSlotId) ?? slots[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="advertise-heading">
      {page.crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-neutral-400">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            {page.crumbs.map((crumb) => (
              <li key={crumb.href} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-neutral-500">/</span>
                <Link to={crumb.href} className="hover:text-white">{crumb.label}</Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mx-auto max-w-2xl text-center">
        {slotsLoaded && (
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-converter-surface px-3 py-1 text-xs font-medium text-neutral-300">
            <span
              className={`size-1.5 rounded-full ${availableCount > 0 ? 'bg-emerald-400' : 'bg-neutral-400'}`}
              aria-hidden="true"
            />
            <span>
              {availableCount > 0
                ? `${availableCount} of 6 sponsor spots open`
                : 'All 6 sponsor spots currently filled'}
            </span>
          </p>
        )}
        <h1
          id="advertise-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em] text-neutral-100"
        >
          {page.h1}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-neutral-400">
          Put your product in front of builders, designers, students, and everyday file-tool users across 9,100+ browser utility pages.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {firstAvailable ? (
            <button
              type="button"
              onClick={() => setSelectedSlot(firstAvailable.id)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-accent px-4 py-2.5 text-sm font-semibold text-brand-ink transition-[background-color,transform] duration-150 hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <span>Claim open spot · ${AD_PRICE_MONTHLY_USD}/mo</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-neutral-800 bg-converter-surface px-4 py-2.5 text-sm font-medium text-neutral-400">
              All 6 spots active
            </span>
          )}
          <a
            href="#sponsor-slots"
            className="inline-flex items-center rounded-xl border border-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-300 transition-[border-color,color] duration-150 hover:border-neutral-600 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            Compare placements
          </a>
        </div>
      </div>

      <dl className="mt-9 grid divide-y divide-neutral-800 border-y border-neutral-800 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="py-4 sm:pr-5">
          <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">Weekly traffic</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight text-neutral-100">100k+ views</dd>
          <p className="mt-1 text-xs leading-relaxed text-neutral-400">Cloudflare-verified across tool & converter routes</p>
        </div>
        <div className="py-4 sm:px-5">
          <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">Site-wide reach</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight text-neutral-100">9,100+ pages</dd>
          <p className="mt-1 text-xs leading-relaxed text-neutral-400">Home, 12 suites, and all format & calculator pages</p>
        </div>
        <div className="py-4 sm:pl-5">
          <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">Flat pricing</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight text-neutral-100">${AD_PRICE_MONTHLY_USD} / month</dd>
          <p className="mt-1 text-xs leading-relaxed text-neutral-400">Self-serve Dodo checkout, cancel anytime</p>
        </div>
      </dl>

      <div id="sponsor-slots" className="mt-8 scroll-mt-6 rounded-2xl border border-neutral-800 bg-converter-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-neutral-100">Sponsor rail placements</h2>
            <p className="mt-1 text-xs text-neutral-400">
              {availableCount} of 6 spots open. Pick a position on the left or right desktop rail to preview and publish.
            </p>
          </div>
          <span className="rounded-full border border-neutral-800 bg-neutral-950 px-3 py-1 text-[11px] font-medium text-neutral-300">
            Instant activation
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] md:items-stretch">
          <div className="flex flex-col gap-2.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">Left rail</p>
            <div className="flex flex-1 flex-col justify-between gap-2.5">
              {leftSlots.map((slot) => (
                <SlotCard
                  key={slot.id}
                  slot={slot}
                  highlighted={inspectedSlotId === slot.id}
                  onSelect={setSelectedSlot}
                  onInspect={setInspectedSlotId}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-950/80 p-4 sm:col-span-2 md:col-span-1">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                  Viewport map
                </span>
                <span className="text-[11px] font-medium text-neutral-300">
                  {slotPositionLabel(inspectedSlot.id)}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-[52px_minmax(0,1fr)_52px] items-center gap-2 rounded-xl border border-neutral-800 bg-converter-ground p-2.5">
                <RailPreviewMini
                  slots={leftSlots}
                  inspectedId={inspectedSlotId}
                  onInspect={setInspectedSlotId}
                  onSelect={setSelectedSlot}
                />
                <div className="flex h-[108px] flex-col items-center justify-center rounded-lg border border-neutral-800/80 bg-converter-surface px-2.5 text-center">
                  <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-400">
                    9,100+ tool pages
                  </span>
                  <div className="mt-2 h-1.5 w-20 rounded-full bg-neutral-800" />
                  <div className="mt-1.5 h-1.5 w-14 rounded-full bg-neutral-800/80" />
                </div>
                <RailPreviewMini
                  slots={rightSlots}
                  inspectedId={inspectedSlotId}
                  onInspect={setInspectedSlotId}
                  onSelect={setSelectedSlot}
                />
              </div>
            </div>

            <div className="mt-4 border-t border-neutral-800 pt-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                Card & attribution
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                32-char brand, 64-char tagline, and 96×96 logo. Links carry{' '}
                <code className="rounded bg-neutral-900 px-1 py-0.5 text-[11px] text-neutral-200">
                  utm_content={inspectedSlot.id}
                </code>.
              </p>
              {inspectedSlot.status === 'available' && (
                <button
                  type="button"
                  onClick={() => setSelectedSlot(inspectedSlot.id)}
                  className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-100 transition-[border-color,background-color] duration-150 hover:border-neutral-500 hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  <span>Select {slotPositionLabel(inspectedSlot.id)}</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">Right rail</p>
            <div className="flex flex-1 flex-col justify-between gap-2.5">
              {rightSlots.map((slot) => (
                <SlotCard
                  key={slot.id}
                  slot={slot}
                  highlighted={inspectedSlotId === slot.id}
                  onSelect={setSelectedSlot}
                  onInspect={setInspectedSlotId}
                />
              ))}
            </div>
          </div>
        </div>

        <ul className="mt-6 grid gap-2.5 border-t border-neutral-800 pt-5 text-xs text-neutral-300 sm:grid-cols-3">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
            <span>32-char title, 64-char tagline & logo</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
            <span>Auto UTM referral tags on every click</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
            <span>SFW products only · Billed via Dodo</span>
          </li>
        </ul>
      </div>

      <div className="mt-8 border-t border-neutral-800/80 pt-6">
        <h2 className="text-sm font-medium tracking-tight text-neutral-200">How placement works</h2>
        <ol className="mt-3 grid gap-4 text-xs leading-relaxed text-neutral-400 sm:grid-cols-3">
          <li>
            <span className="font-semibold text-neutral-200">1. Choose a rail spot</span>
            <p className="mt-1">Select any open Top, Middle, or Bottom placement on either side rail.</p>
          </li>
          <li>
            <span className="font-semibold text-neutral-200">2. Preview your card</span>
            <p className="mt-1">Add your brand name, tagline, destination URL, and optional 96×96 logo.</p>
          </li>
          <li>
            <span className="font-semibold text-neutral-200">3. Go live after checkout</span>
            <p className="mt-1">Complete Dodo payment and your card goes live across all 9,100+ pages immediately.</p>
          </li>
        </ol>
      </div>

      <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>Zero ad trackers on visitors. Sponsors get clean UTM referral attribution in their own analytics.</span>
      </p>

      {page.faqs.length > 0 && (
        <FaqPillCloud faqs={page.faqs} headingId="advertise-faq-heading" className="mt-10 pt-7" />
      )}

      <AdCheckoutModal slotId={selectedSlot} onClose={() => setSelectedSlot(null)} />
    </section>
  )
}
