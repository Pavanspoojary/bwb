import { useEffect, useState } from 'react'
import { ArrowUpRight, CheckCircle2, ChevronDown, ExternalLink, LockKeyhole } from 'lucide-react'
import { Link } from '../lib/seo/router'
import type { Page } from '../lib/seo/pages'
import { AD_PRICE_MONTHLY_USD, emptyPublicSlots, isValidSlotId, withSponsorUtm, type AdSlotId, type PublicAdSlot } from '../lib/ads'
import { AdCheckoutModal } from './AdCheckoutModal'
import { FaqPillCloud } from './FaqPillCloud'

function slotLabel(id: AdSlotId): string {
  const [side, num] = id.split('-')
  return `${side === 'left' ? 'Left' : 'Right'} rail · Spot ${num}`
}

export function AdvertisePage({ page }: { page: Page }) {
  const [slots, setSlots] = useState<PublicAdSlot[]>(() => emptyPublicSlots())
  const [selectedSlot, setSelectedSlot] = useState<AdSlotId | null>(() => {
    if (typeof window === 'undefined') return null
    const q = new URLSearchParams(window.location.search).get('slot')
    return isValidSlotId(q) ? q : null
  })

  useEffect(() => {
    let active = true
    fetch('/api/ads/slots', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { slots?: PublicAdSlot[] } | null) => {
        if (active && Array.isArray(data?.slots) && data.slots.length === 6) {
          setSlots(data.slots)
        }
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  const availableCount = slots.filter((s) => s.status === 'available').length

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="advertise-heading">
      {page.crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-neutral-400">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            {page.crumbs.map((crumb) => (
              <li key={crumb.href} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-neutral-600">/</span>
                <Link to={crumb.href} className="hover:text-white">{crumb.label}</Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mb-8 text-center">
        <h1
          id="advertise-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page.h1}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-neutral-400">
          Put your product in front of builders, designers, students, and everyday file-tool users across 9,100+ browser utility pages.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-neutral-800 bg-converter-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500">Weekly traffic</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-100">80k+ views</p>
          <p className="mt-1 text-xs text-neutral-400">Cloudflare verified across tool & converter pages</p>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-converter-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500">Site-wide reach</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-100">9,100+ pages</p>
          <p className="mt-1 text-xs text-neutral-400">Home, 12 suites, and all format & calculator routes</p>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-converter-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500">Flat pricing</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-100">${AD_PRICE_MONTHLY_USD} / month</p>
          <p className="mt-1 text-xs text-neutral-400">Instant self-serve checkout, cancel anytime</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-neutral-800 bg-converter-surface p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-neutral-100">Live sponsor slots</h2>
            <p className="mt-1 text-xs text-neutral-400">
              {availableCount} of 6 spots open right now. Click an available spot to preview and go live immediately.
            </p>
          </div>
          <span className="rounded-full border border-neutral-800 bg-neutral-950 px-3 py-1 text-[11px] font-medium text-neutral-300">
            No free trials · Instant activation
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => {
            if (slot.status === 'active' && slot.targetUrl && slot.title) {
              return (
                <a
                  key={slot.id}
                  href={withSponsorUtm(slot.targetUrl, slot.id)}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-950 p-4 transition-colors hover:border-neutral-700"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      {slotLabel(slot.id)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-emerald-400">
                      Live <ExternalLink className="size-2.5" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    {slot.iconUrl ? (
                      <img src={slot.iconUrl} alt="" className="size-9 shrink-0 rounded-lg border border-neutral-800 object-cover" />
                    ) : (
                      <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-neutral-800 bg-neutral-900 text-xs font-semibold text-neutral-300">
                        {slot.title.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-neutral-100">{slot.title}</p>
                      {slot.tagline && <p className="line-clamp-2 text-xs text-neutral-400">{slot.tagline}</p>}
                    </div>
                  </div>
                </a>
              )
            }

            if (slot.status === 'pending') {
              return (
                <div
                  key={slot.id}
                  className="flex flex-col justify-between rounded-xl border border-dashed border-neutral-800/60 bg-neutral-950/40 p-4"
                >
                  <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-600">
                    {slotLabel(slot.id)}
                  </span>
                  <div className="mt-4">
                    <p className="text-xs font-medium text-neutral-400">Reserved</p>
                    <p className="mt-0.5 text-[11px] text-neutral-600">Checkout in progress</p>
                  </div>
                </div>
              )
            }

            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSelectedSlot(slot.id)}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-dashed border-neutral-800 bg-neutral-950/70 p-4 text-left transition-colors hover:border-neutral-600 hover:bg-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                    {slotLabel(slot.id)}
                  </span>
                  <ArrowUpRight className="size-3.5 text-neutral-600 transition-colors group-hover:text-neutral-200" aria-hidden="true" />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-neutral-100">Available</span>
                  <span className="text-xs font-medium text-brand-signal">${AD_PRICE_MONTHLY_USD}/mo</span>
                </div>
              </button>
            )
          })}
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

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>Zero ad trackers on visitors. Sponsors get clean UTM referral attribution in their own analytics.</span>
      </p>

      {page.faqs.length > 0 && (
        <details open className="group mt-8 border-t border-neutral-800/70 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:text-neutral-100">
            <span>FAQ</span>
            <ChevronDown className="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="pt-4">
            <FaqPillCloud faqs={page.faqs} headingId="advertise-faq-heading" />
          </div>
        </details>
      )}

      <AdCheckoutModal slotId={selectedSlot} onClose={() => setSelectedSlot(null)} />
    </section>
  )
}
