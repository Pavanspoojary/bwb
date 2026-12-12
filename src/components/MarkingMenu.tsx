import { TOOL_COUNTS } from '../lib/seo/pages'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ArrowUpRight, Calculator, Camera, Clock, Database, Download, FileText, Film, Home, Image, Info, Monitor, Palette, Pin, Search, Shield, Sparkles, Type, X } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { CONVERSION_COUNT } from '../lib/converters/file-formats'
import { getPinnedTools, getRecentTools, togglePinnedTool, type RecentTool } from '../lib/recent-tools'
import { searchSite, type SearchEntry } from '../lib/search-index'

interface NavItem {
  id: string
  label: string
  hint: string
  to: string
  icon: typeof Home
}

const ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', hint: 'Dial', to: '/', icon: Home },
  { id: 'converter', label: 'Converter', hint: `${CONVERSION_COUNT.toLocaleString('en-US')}+ pairs`, to: '/converter/', icon: ArrowLeftRight },
  { id: 'devices', label: 'Devices', hint: `${TOOL_COUNTS['/devices/']} tools`, to: '/devices/', icon: Monitor },
  { id: 'id-tools', label: 'ID & Exam Prep', hint: `${TOOL_COUNTS['/id-tools/']} tools`, to: '/id-tools/', icon: Camera },
  { id: 'privacy', label: 'Privacy & Security', hint: `${TOOL_COUNTS['/privacy-tools/']} tools`, to: '/privacy-tools/', icon: Shield },
  { id: 'pdf-tools', label: 'PDF Toolkit', hint: `${TOOL_COUNTS['/pdf-tools/']} tools`, to: '/pdf-tools/', icon: FileText },
  { id: 'image-tools', label: 'Image Toolkit', hint: 'Compress / PNG / Palette', to: '/image-tools/', icon: Image },
  { id: 'media-tools', label: 'Media Toolkit', hint: 'Trim / Compress / Mute', to: '/media-tools/', icon: Film },
  { id: 'finance-tools', label: 'Finance & Calculators', hint: 'EMI / SIP / Compound', to: '/finance-tools/', icon: Calculator },
  { id: 'text-tools', label: 'Text & Writing', hint: 'Clean / Case / Slug', to: '/text-tools/', icon: Type },
  { id: 'design-tools', label: 'Design & CSS', hint: 'Gradients / SVG', to: '/design-tools/', icon: Sparkles },
  { id: 'data-tools', label: 'Data & Sheets', hint: 'Table / Chart / SQL', to: '/data-tools/', icon: Database },
  { id: 'tools', label: 'Developer Tools', hint: `${TOOL_COUNTS['/tools/']} tools`, to: '/tools/', icon: Palette },
  { id: 'about', label: 'About', hint: 'Local-first', to: '/about/', icon: Info },
]

interface MarkingMenuProps {
  open: boolean
  currentPath: string
  onClose: () => void
  onNavigate?: (to: string) => void
  canInstall?: boolean
  onInstall?: () => void
}

const MENU_BASE_ENTRIES: SearchEntry[] = ITEMS.map((item) => ({
  id: item.id,
  title: item.label,
  category: 'suite',
  to: item.to,
  keywords: item.hint,
}))

const prefetched = new Set<string>()
function prefetchRoute(to: string) {
  if (prefetched.has(to)) return
  prefetched.add(to)
  if (to.startsWith('/devices')) void import('./DeviceSuite')
  else if (to.startsWith('/id-tools')) void import('./IdSuite')
  else if (to.startsWith('/privacy-tools')) void import('./PrivacySuite')
  else if (to.startsWith('/tools')) void import('./ToolsSuite')
  else if (to.startsWith('/pdf-tools')) void import('./PdfSuite')
  else if (to.startsWith('/image-tools')) void import('./ImageSuite')
  else if (to.startsWith('/media-tools')) void import('./MediaSuite')
  else if (to.startsWith('/finance-tools')) void import('./FinanceSuite')
  else if (to.startsWith('/text-tools')) void import('./TextSuite')
  else if (to.startsWith('/design-tools')) void import('./DesignSuite')
  else if (to.startsWith('/data-tools')) void import('./DataSuite')
  else if (to.startsWith('/converter')) void import('./FileConverter')
  else if (to.startsWith('/about')) void import('./SeoPageView')
}

export function MarkingMenu({ open, currentPath, onClose, onNavigate, canInstall, onInstall }: MarkingMenuProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recent, setRecent] = useState<RecentTool[]>([])
  const [pinned, setPinned] = useState<RecentTool[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim()
    if (!q) {
      return ITEMS.map((item) => ({
        id: item.id,
        label: item.label,
        badge: '',
        to: item.to,
        icon: item.icon,
      }))
    }
    const iconById = new Map(ITEMS.map((item) => [item.id, item.icon]))
    return searchSite(q, { limit: 12, baseEntries: MENU_BASE_ENTRIES }).map((entry) => ({
      id: entry.id,
      label: entry.title,
      badge: entry.category,
      to: entry.to,
      icon: iconById.get(entry.id) ?? Search,
    }))
  }, [query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setRecent(getRecentTools())
    setPinned(getPinnedTools())
    const currentIdx = ITEMS.findIndex((item) =>
      item.to === '/' ? currentPath === '/' : currentPath.startsWith(item.to.replace(/#.*/, '')),
    )
    setActiveIndex(Math.max(0, currentIdx))
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [open, currentPath])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0))
      } else if (e.key === 'Enter') {
        const active = filtered[activeIndex]
        if (active && onNavigate) {
          e.preventDefault()
          onNavigate(active.to)
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, filtered, activeIndex, onClose, onNavigate])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-[3px] sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bwb-enter w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-800 bg-converter-surface shadow-[0_24px_64px_-12px_rgba(0,0,0,0.75)]"
      >
        <label className="flex items-center gap-2.5 border-b border-neutral-800/80 px-4 py-3 text-neutral-400">
          <Search className="size-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
          <span className="sr-only">Jump to page</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to..."
            className="w-full min-w-0 bg-transparent text-sm text-neutral-100 placeholder:text-neutral-500 focus-visible:outline-none"
          />
          <kbd className="shrink-0 rounded-md border border-neutral-700/75 bg-neutral-800/90 px-1.5 py-0.5 font-mono text-[10px] text-neutral-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_0_#09090b]">ESC</kbd>
        </label>

        {filtered.length > 0 ? (
          <ul className="grid grid-cols-1 gap-0.5 p-2 sm:grid-cols-2">
            {filtered.map((item, idx) => {
              const Icon = item.icon
              const isActive = idx === activeIndex
              return (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    onMouseEnter={() => {
                      setActiveIndex(idx)
                      prefetchRoute(item.to)
                    }}
                    onFocus={() => prefetchRoute(item.to)}
                    onClick={onClose}
                    className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors duration-100 ${
                      isActive ? 'bg-neutral-900/80 text-neutral-100' : 'text-neutral-300 hover:bg-neutral-900/60'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`size-3.5 shrink-0 ${isActive ? 'text-neutral-100' : 'text-neutral-500'}`}
                        strokeWidth={1.65}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium tracking-[-0.01em]">{item.label}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {item.badge && (
                        <span className="text-[10px] uppercase tracking-[0.08em] text-neutral-500">
                          {item.badge}
                        </span>
                      )}
                      <ArrowUpRight className={`size-3 shrink-0 text-neutral-500 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-xs text-neutral-500">No matching pages.</p>
        )}

        {query.trim() === '' && pinned.length > 0 && (
          <div className="border-t border-neutral-800/80 px-2 pb-2 pt-2">
            <p className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-500">Pinned</p>
            <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
              {pinned.map((item) => (
                <div
                  key={item.path}
                  className="group flex items-center justify-between gap-1 rounded-lg px-2.5 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-900/70 hover:text-neutral-100"
                >
                  <Link
                    to={item.path}
                    onClick={onClose}
                    className="flex min-w-0 flex-1 items-center gap-2"
                  >
                    <Pin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                    <span className="truncate font-medium tracking-[-0.01em]">{item.label}</span>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Unpin ${item.label}`}
                    onClick={() => setPinned(togglePinnedTool(item.path, item.label))}
                    className="rounded p-0.5 text-neutral-500 opacity-0 transition hover:text-neutral-100 group-hover:opacity-100"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {query.trim() === '' && recent.length > 0 && (
          <div className="border-t border-neutral-800/80 px-2 pb-2.5 pt-2">
            <p className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-500">Recent</p>
            <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
              {recent.slice(0, 4).map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-900/70 hover:text-neutral-100"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Clock className="size-3.5 shrink-0 text-neutral-500 group-hover:text-neutral-300" aria-hidden="true" />
                    <span className="truncate font-medium tracking-[-0.01em]">{item.label}</span>
                  </span>
                  <ArrowUpRight className="size-3 shrink-0 text-neutral-600 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {canInstall && onInstall && (
          <div className="border-t border-neutral-800/80 px-3 py-2.5">
            <button
              type="button"
              onClick={() => {
                onInstall()
                onClose()
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-accent px-3 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Install BuiltWhileBroke App (Offline)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
