import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, Menu, Moon, PanelLeft, Search, Sun, X } from 'lucide-react'
import { Link } from '../lib/seo/router'

export function BwbMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
      <path
        fill="currentColor"
        d="M10.5 10.5a1.5 1.5 0 0 1 1.5-1.5h5a3.5 3.5 0 0 1 2.4 6.05A3.75 3.75 0 0 1 17.25 23H12a1.5 1.5 0 0 1-1.5-1.5v-11Zm2.8 1.3v2.9h3.4a1.45 1.45 0 1 0 0-2.9h-3.4Zm0 5.4v3.2h3.75a1.6 1.6 0 1 0 0-3.2H13.3Z"
      />
    </svg>
  )
}

type NavItem = {
  code: string
  label: string
  to: string
}

type NavGroup = {
  id: string
  label: string
  badge?: string
  items: NavItem[]
}

const TOP_ITEMS: NavItem[] = [
  { code: 'HM-01', label: 'Overview', to: '/' },
  { code: 'CV-01', label: 'All-Type Converter', to: '/converter/' },
]

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'converting',
    label: 'Converting',
    items: [
      { code: 'CV-02', label: 'Images', to: '/converter/images/' },
      { code: 'CV-03', label: 'Video', to: '/converter/video/' },
      { code: 'CV-04', label: 'Audio', to: '/converter/audio/' },
      { code: 'CV-05', label: 'Documents', to: '/converter/documents/' },
      { code: 'CV-06', label: 'Data & Code', to: '/converter/data/' },
      { code: 'CV-07', label: 'Archives', to: '/converter/archives/' },
    ],
  },
  {
    id: 'devices',
    label: 'Device Testing',
    items: [
      { code: 'DV-01', label: 'All Device Tests', to: '/devices/' },
      { code: 'DV-02', label: 'Keyboard Test', to: '/devices/#keyboard' },
      { code: 'DV-03', label: 'Mouse & Click', to: '/devices/#mouse' },
      { code: 'DV-04', label: 'Microphone', to: '/devices/#mic' },
      { code: 'DV-05', label: 'Webcam', to: '/devices/#camera' },
      { code: 'DV-06', label: 'Display & Dead Pixel', to: '/devices/#display' },
    ],
  },
  {
    id: 'id-prep',
    label: 'ID & Exam Prep',
    badge: '8 tools',
    items: [
      { code: 'ID-01', label: 'ID & Exam Suite', to: '/id-tools/' },
      { code: 'ID-02', label: 'Passport Photo', to: '/id-tools/#passport' },
      { code: 'ID-03', label: 'Signature Resizer', to: '/id-tools/#signature' },
      { code: 'ID-04', label: 'Photo + Sig Joiner', to: '/id-tools/#joiner' },
      { code: 'ID-05', label: 'KB Image Compressor', to: '/id-tools/#compress' },
      { code: 'ID-06', label: 'Print Sheet Generator', to: '/id-tools/#sheet' },
    ],
  },
  {
    id: 'privacy',
    label: 'Privacy & Security',
    badge: '10 tools',
    items: [
      { code: 'PV-01', label: 'Privacy Suite', to: '/privacy-tools/' },
      { code: 'PV-02', label: 'Metadata Remover', to: '/privacy-tools/#exif' },
      { code: 'PV-03', label: 'PDF Redaction', to: '/privacy-tools/#redact' },
      { code: 'PV-04', label: 'Face Blurring', to: '/privacy-tools/#blur' },
      { code: 'PV-05', label: 'File Encryption', to: '/privacy-tools/#encrypt' },
      { code: 'PV-06', label: 'PDF Password Lock', to: '/privacy-tools/#pdf-lock' },
    ],
  },
]

interface SidebarNavProps {
  currentPath: string
  theme: 'dark' | 'light'
  onToggleTheme: (next: 'dark' | 'light') => void
  collapsed: boolean
  onToggleCollapse: () => void
}

function isItemActive(itemTo: string, currentPath: string, currentHash: string): boolean {
  const [base, hash] = itemTo.split('#')
  if (hash) {
    return currentPath === base && currentHash === `#${hash}`
  }
  if (itemTo === '/') return currentPath === '/'
  return currentPath === itemTo && !currentHash
}

export function SidebarNav({
  currentPath,
  theme,
  onToggleTheme,
  collapsed,
  onToggleCollapse,
}: SidebarNavProps) {
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    converting: true,
    devices: true,
    'id-prep': true,
    privacy: true,
  })
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''))
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMobileOpen(false)
    setHash(typeof window !== 'undefined' ? window.location.hash : '')
  }, [currentPath])

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (window.innerWidth < 1024) {
          setMobileOpen(true)
          window.setTimeout(() => searchRef.current?.focus(), 60)
        } else {
          if (collapsed) onToggleCollapse()
          window.setTimeout(() => searchRef.current?.focus(), 60)
        }
      } else if (event.key === 'Escape' && mobileOpen) {
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [collapsed, mobileOpen, onToggleCollapse])

  const normalized = query.trim().toLowerCase()

  const filteredTop = useMemo(() => {
    if (!normalized) return TOP_ITEMS
    return TOP_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(normalized) || item.code.toLowerCase().includes(normalized),
    )
  }, [normalized])

  const filteredGroups = useMemo(() => {
    if (!normalized) return NAV_GROUPS
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(normalized) ||
          item.code.toLowerCase().includes(normalized) ||
          group.label.toLowerCase().includes(normalized),
      ),
    })).filter((group) => group.items.length > 0)
  }, [normalized])

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const sidebarBody = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-converter-ground text-neutral-300">
      <div className="flex h-14 shrink-0 items-center justify-between px-3.5">
        <Link
          to="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 rounded-md px-1 py-1 text-[13.5px] font-medium tracking-[-0.02em] text-neutral-100 transition-opacity hover:opacity-90"
        >
          <BwbMark />
          <span>builtwhilebroke.</span>
        </Link>

        <button
          type="button"
          onClick={isMobile ? () => setMobileOpen(false) : onToggleCollapse}
          aria-label={isMobile ? 'Close navigation menu' : 'Collapse sidebar'}
          className="grid size-7 place-items-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-900 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
        >
          {isMobile ? <X className="size-4" aria-hidden="true" /> : <PanelLeft className="size-4" aria-hidden="true" />}
        </button>
      </div>

      <div className="px-3 pb-2.5">
        <label className="flex h-8.5 items-center gap-2 rounded-lg border border-neutral-800/90 bg-neutral-900/45 px-2.5 text-neutral-400 transition-colors focus-within:border-neutral-600 focus-within:bg-neutral-900/80">
          <Search className="size-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
          <span className="sr-only">Search navigation</span>
          <input
            ref={isMobile ? undefined : searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-neutral-500 hover:text-neutral-200"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : (
            <span className="flex shrink-0 items-center gap-0.5 font-mono text-[10px] text-neutral-500">
              <kbd className="rounded border border-neutral-800 bg-converter-surface px-1 py-0.5 leading-none">⌘</kbd>
              <kbd className="rounded border border-neutral-800 bg-converter-surface px-1 py-0.5 leading-none">K</kbd>
            </span>
          )}
        </label>
      </div>

      <nav aria-label="Primary sidebar" className="flex-1 overflow-y-auto px-3 py-1.5">
        {filteredTop.length > 0 && (
          <ul className="space-y-0.5 border-l border-neutral-800/80 pl-0">
            {filteredTop.map((item) => {
              const active = isItemActive(item.to, currentPath, hash)
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={() => isMobile && setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex items-center gap-2 rounded-r-md py-1.5 pl-3 pr-2 text-[12.5px] transition-colors duration-150 ${
                      active
                        ? 'bg-neutral-800/75 font-medium text-neutral-100 before:absolute before:bottom-1 before:left-[-1px] before:top-1 before:w-[2px] before:rounded-full before:bg-neutral-100'
                        : 'text-neutral-400 hover:bg-neutral-900/70 hover:text-neutral-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] tracking-tight text-neutral-500">{item.code}</span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-4 space-y-3.5">
          {filteredGroups.map((group) => {
            const isOpen = normalized ? true : openGroups[group.id]
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between rounded px-1 py-1 text-left text-[12px] font-medium text-neutral-300 transition-colors hover:text-neutral-100"
                >
                  <span className="flex items-center gap-2">
                    <span>{group.label}</span>
                    {group.badge && (
                      <span className="font-mono text-[10px] text-neutral-500">{group.badge}</span>
                    )}
                  </span>
                  <ChevronDown
                    className={`size-3.5 text-neutral-500 transition-transform duration-150 ${isOpen ? '' : '-rotate-90'}`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <ul className="mt-1 space-y-0.5 border-l border-neutral-800/80 pl-0">
                    {group.items.map((item) => {
                      const active = isItemActive(item.to, currentPath, hash)
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            onClick={() => isMobile && setMobileOpen(false)}
                            aria-current={active ? 'page' : undefined}
                            className={`relative flex items-center gap-2 rounded-r-md py-1.5 pl-3 pr-2 text-[12.5px] transition-colors duration-150 ${
                              active
                                ? 'bg-neutral-800/75 font-medium text-neutral-100 before:absolute before:bottom-1 before:left-[-1px] before:top-1 before:w-[2px] before:rounded-full before:bg-neutral-100'
                                : 'text-neutral-400 hover:bg-neutral-900/70 hover:text-neutral-200'
                            }`}
                          >
                            <span className="font-mono text-[10px] tracking-tight text-neutral-500">{item.code}</span>
                            <span className="truncate">{item.label}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}

          {filteredTop.length === 0 && filteredGroups.length === 0 && (
            <p className="px-1 py-4 text-xs text-neutral-500">No menu items match &ldquo;{query}&rdquo;.</p>
          )}
        </div>
      </nav>

      <div className="shrink-0 space-y-2.5 border-t border-neutral-800/70 p-3">
        <div className="flex items-center justify-between rounded-lg border border-neutral-800/90 bg-neutral-900/45 px-2.5 py-1.5">
          <div className="flex items-center gap-2.5 text-[11.5px] text-neutral-400">
            <Link
              to="/about/"
              onClick={() => isMobile && setMobileOpen(false)}
              className="transition-colors hover:text-neutral-100"
            >
              About
            </Link>
            <span className="text-neutral-700" aria-hidden="true">/</span>
            <Link
              to="/privacy/"
              onClick={() => isMobile && setMobileOpen(false)}
              className="transition-colors hover:text-neutral-100"
            >
              Privacy
            </Link>
          </div>

          <div
            role="group"
            aria-label="Color theme"
            className="flex items-center rounded-md border border-neutral-800 bg-converter-surface p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              aria-label="Light mode"
              aria-pressed={theme === 'light'}
              className={`grid size-5.5 place-items-center rounded transition-colors ${
                theme === 'light'
                  ? 'bg-brand-accent text-brand-ink'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <Sun className="size-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              aria-label="Dark mode"
              aria-pressed={theme === 'dark'}
              className={`grid size-5.5 place-items-center rounded transition-colors ${
                theme === 'dark'
                  ? 'bg-brand-accent text-brand-ink'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <Moon className="size-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        <Link
          to="/converter/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="group flex items-center justify-between rounded-lg border border-neutral-800/80 bg-converter-surface/60 px-3 py-2.5 transition-colors hover:border-neutral-700 hover:bg-converter-surface"
        >
          <div>
            <p className="text-[11.5px] font-medium text-neutral-100">Start converting</p>
            <p className="font-mono text-[10px] text-neutral-500">Zero uploads · Local</p>
          </div>
          <ArrowUpRight
            className="size-3.5 text-neutral-500 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-100"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  )

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-800/80 bg-converter-ground/90 px-4 backdrop-blur-md lg:hidden">
        <Link to="/" className="flex items-center gap-2 text-[13.5px] font-medium tracking-[-0.02em] text-neutral-100">
          <BwbMark />
          <span>builtwhilebroke.</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="grid size-8 place-items-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-neutral-100"
          >
            {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            className="grid size-8 place-items-center rounded-md border border-neutral-800 text-neutral-300 transition-colors hover:bg-neutral-900 hover:text-neutral-100"
          >
            <Menu className="size-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-neutral-800/80 shadow-2xl">
            {sidebarBody(true)}
          </aside>
        </div>
      )}

      {collapsed ? (
        <div className="fixed left-4 top-4 z-30 hidden lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="grid size-8 place-items-center rounded-lg border border-neutral-800 bg-converter-surface/90 text-neutral-400 shadow-lg backdrop-blur-md transition-colors hover:border-neutral-700 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            <PanelLeft className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <aside className="sticky top-0 hidden h-screen w-[256px] shrink-0 border-r border-neutral-800/80 lg:block">
          {sidebarBody(false)}
        </aside>
      )}
    </>
  )
}
