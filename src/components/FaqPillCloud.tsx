import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Faq } from '../lib/seo/pages'

interface FaqPillCloudProps {
  faqs: readonly Faq[]
  headingId?: string
  className?: string
}

export function FaqPillCloud({ faqs, headingId = 'faq-heading', className = '' }: FaqPillCloudProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [displayIndex, setDisplayIndex] = useState<number | null>(null)
  const [entered, setEntered] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setActiveIndex(null)
    setDisplayIndex(null)
    setEntered(false)
  }, [faqs])

  useEffect(() => {
    if (activeIndex !== null) {
      setDisplayIndex(activeIndex)
      const raf = window.requestAnimationFrame(() => {
        setEntered(true)
      })
      return () => window.cancelAnimationFrame(raf)
    }
    setEntered(false)
    const timer = window.setTimeout(() => {
      setDisplayIndex(null)
    }, 260)
    return () => window.clearTimeout(timer)
  }, [activeIndex])

  useEffect(() => {
    if (activeIndex === null) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setActiveIndex(null)
    }
    function onPointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setActiveIndex(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [activeIndex])

  if (faqs.length === 0) return null

  const isOpen = activeIndex !== null
  const activeFaq = displayIndex !== null ? faqs[displayIndex] : null
  const relatedIndices = displayIndex !== null
    ? faqs
        .map((_, idx) => idx)
        .filter((idx) => idx !== displayIndex)
        .slice(0, 2)
    : []

  return (
    <section aria-labelledby={headingId} className={`border-t border-neutral-800 pt-6 ${className}`}>
      <h2 id={headingId} className="text-center text-base font-medium tracking-tight text-neutral-200">
        Frequently asked questions
      </h2>

      <div
        ref={containerRef}
        className={`relative mx-auto mt-5 max-w-3xl transition-[min-height] duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'min-h-[196px]' : 'min-h-0'
        }`}
      >
        <div
          className={`flex flex-wrap items-center justify-center gap-2.5 transition-[opacity,filter,transform] duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen ? 'pointer-events-none scale-[0.985] select-none opacity-30 blur-[2.5px]' : 'scale-100 opacity-100 blur-0'
          }`}
        >
          {faqs.map((faq, idx) => {
            const isSelected = activeIndex === idx
            return (
              <button
                key={faq.q}
                type="button"
                aria-expanded={isSelected}
                onClick={() => setActiveIndex(idx)}
                className={
                  isSelected
                    ? 'rounded-full border border-dashed border-neutral-700/90 bg-transparent px-4 py-2 text-sm text-transparent transition-[border-color,background-color,color,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
                    : 'rounded-full border border-neutral-800 bg-neutral-900/85 px-4 py-2 text-sm text-neutral-200 transition-[border-color,background-color,color,transform] duration-[250ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-neutral-700 hover:bg-neutral-800/90 hover:text-white active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal'
                }
              >
                {faq.q}
              </button>
            )
          })}
        </div>

        {activeFaq && (
          <div
            role="dialog"
            aria-label={activeFaq.q}
            className={`absolute inset-x-0 top-1/2 z-20 mx-auto w-full max-w-lg -translate-y-1/2 rounded-2xl border border-neutral-800 bg-[#141416]/95 p-4 shadow-2xl backdrop-blur-md transition-[opacity,transform,filter] duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-5 ${
              entered && isOpen
                ? 'scale-100 opacity-100 blur-0'
                : 'pointer-events-none scale-[0.93] opacity-0 blur-[2px]'
            }`}
          >
            <div key={activeFaq.q} className="bwb-faq-swap">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-sm font-semibold text-white sm:text-base">{activeFaq.q}</h3>
                <button
                  type="button"
                  aria-label="Close answer"
                  onClick={() => setActiveIndex(null)}
                  className="grid size-7 shrink-0 place-items-center rounded-full border border-neutral-700 bg-neutral-900 text-neutral-300 transition-[border-color,color,transform] duration-150 hover:border-neutral-500 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-3 rounded-xl border border-neutral-800/90 bg-[#0b0b0c] px-4 py-3 text-sm leading-relaxed text-neutral-300">
                {activeFaq.a}
              </div>

              {relatedIndices.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                  <span className="text-neutral-500">Related</span>
                  {relatedIndices.map((idx) => (
                    <button
                      key={faqs[idx].q}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className="text-left text-neutral-300 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:underline"
                    >
                      {faqs[idx].q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Keep FAQ answers in DOM for SEO prerendering and screen readers */}
      <dl className="sr-only">
        {faqs.map((faq) => (
          <div key={faq.q}>
            <dt>{faq.q}</dt>
            <dd>{faq.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
