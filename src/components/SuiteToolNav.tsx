import { useEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link } from '../lib/seo/router'

export interface SuiteToolNavItem<T extends string = string> {
  id: T
  short: string
  icon: LucideIcon
}

export interface SuiteToolNavExtraLink {
  to: string
  label: string
  icon: LucideIcon
}

interface SuiteToolNavProps<T extends string> {
  label: string
  tools: readonly SuiteToolNavItem<T>[]
  activeId: T
  getHref: (id: T) => string
  extraLinks?: readonly SuiteToolNavExtraLink[]
}

export function SuiteToolNav<T extends string>({
  label,
  tools,
  activeId,
  getHref,
  extraLinks,
}: SuiteToolNavProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState({ left: false, right: false })

  const updateFade = () => {
    const el = scrollRef.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setFade((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
  }

  useEffect(() => {
    updateFade()
    const el = scrollRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(updateFade)
    ro.observe(el)
    return () => ro.disconnect()
  }, [tools.length, extraLinks?.length])

  useEffect(() => {
    const activeEl = scrollRef.current?.querySelector<HTMLElement>('[aria-current="page"]')
    activeEl?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [activeId])

  const maskGradient = fade.left && fade.right
    ? 'linear-gradient(to right, transparent 0px, black 44px, black calc(100% - 44px), transparent 100%)'
    : fade.left
      ? 'linear-gradient(to right, transparent 0px, black 44px, black 100%)'
      : fade.right
        ? 'linear-gradient(to right, black 0px, black calc(100% - 44px), transparent 100%)'
        : undefined

  return (
    <nav aria-label={label} className="relative mx-auto w-fit max-w-[min(100%,38rem)]">
      <div
        ref={scrollRef}
        onScroll={updateFade}
        style={maskGradient ? { maskImage: maskGradient, WebkitMaskImage: maskGradient } : undefined}
        className="bwb-no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto scroll-smooth px-4 py-0.5"
      >
        {tools.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeId
          return (
            <Link
              key={tool.id}
              to={getHref(tool.id)}
              aria-current={selected ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                selected
                  ? 'border border-neutral-700/90 bg-neutral-800/95 text-white shadow-sm'
                  : 'border border-transparent text-neutral-400 hover:bg-neutral-900/70 hover:text-neutral-100'
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{tool.short}</span>
            </Link>
          )
        })}
        {extraLinks?.map((extra) => {
          const ExtraIcon = extra.icon
          return (
            <Link
              key={extra.to}
              to={extra.to}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-3.5 py-1.5 text-xs font-medium text-neutral-400 transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-neutral-900/70 hover:text-neutral-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <ExtraIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{extra.label}</span>
            </Link>
          )
        })}
      </div>

      {fade.right && (
        <button
          type="button"
          onClick={() => scrollRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
          aria-label="Scroll right for more tools"
          className="hidden shrink-0 select-none items-center gap-1 text-neutral-400 transition-colors hover:text-neutral-200 sm:absolute sm:left-full sm:top-1/2 sm:ml-2 sm:flex sm:-translate-y-1/2"
        >
          <svg viewBox="0 0 34 22" fill="none" className="size-6 shrink-0 text-neutral-400/80" aria-hidden="true">
            <path
              d="M30 5 C 20 3, 12 8, 5 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M9 8 L4 15 L12 16"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span
            className="-rotate-2 whitespace-nowrap text-xs leading-none tracking-wide"
            style={{ fontFamily: "'Architects Daughter', 'Plus Jakarta Sans', sans-serif" }}
          >
            Scroll for more
          </span>
        </button>
      )}
    </nav>
  )
}
