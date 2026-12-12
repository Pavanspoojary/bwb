import { Suspense, lazy, useEffect, useState } from 'react'
import { Check, ChevronDown, LockKeyhole, Menu, Moon, Pin, Share2, Sun } from 'lucide-react'
import { BwbHub } from './components/BwbHub'
import { FaqPillCloud } from './components/FaqPillCloud'
import { SideAdRails } from './components/SideAdRails'
import { applyHead, headFor } from './lib/seo/meta'
import { usePathname, Link, navigate } from './lib/seo/router'
import { MULTI_PATH, pageFor, type Faq } from './lib/seo/pages'
import { isToolPinned, recordRecentTool, togglePinnedTool } from './lib/recent-tools'
import { CONVERSION_COUNT } from './lib/converters/file-formats'

const MultiExport = lazy(() => import('./components/utilities/Pictures').then(m => ({ default: m.MultiExport })))
const DeviceSuite = lazy(() => import('./components/DeviceSuite').then((m) => ({ default: m.DeviceSuite })))
const IdSuite = lazy(() => import('./components/IdSuite').then((m) => ({ default: m.IdSuite })))
const MarkingMenu = lazy(() => import('./components/MarkingMenu').then((m) => ({ default: m.MarkingMenu })))
const PdfSuite = lazy(() => import('./components/PdfSuite').then((m) => ({ default: m.PdfSuite })))
const ImageSuite = lazy(() => import('./components/ImageSuite').then((m) => ({ default: m.ImageSuite })))
const MediaSuite = lazy(() => import('./components/MediaSuite').then((m) => ({ default: m.MediaSuite })))
const FinanceSuite = lazy(() => import('./components/FinanceSuite').then((m) => ({ default: m.FinanceSuite })))
const TextSuite = lazy(() => import('./components/TextSuite').then((m) => ({ default: m.TextSuite })))
const DesignSuite = lazy(() => import('./components/DesignSuite').then((m) => ({ default: m.DesignSuite })))
const DataSuite = lazy(() => import('./components/DataSuite').then((m) => ({ default: m.DataSuite })))
const PrivacySuite = lazy(() => import('./components/PrivacySuite').then((m) => ({ default: m.PrivacySuite })))
const ToolsSuite = lazy(() => import('./components/ToolsSuite').then((m) => ({ default: m.ToolsSuite })))
const AdvertisePage = lazy(() => import('./components/AdvertisePage').then((m) => ({ default: m.AdvertisePage })))
const NotFoundPage = lazy(() => import('./components/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))
const FooterPixelWordmark = lazy(() => import('./components/FooterPixelWordmark').then((m) => ({ default: m.FooterPixelWordmark })))
const FileConverter = lazy(() => import('./components/FileConverter').then((m) => ({ default: m.FileConverter })))
const Vectorizer = lazy(() => import('./components/Vectorizer').then((m) => ({ default: m.Vectorizer })))
const FormatCatalog = lazy(() => import('./components/FormatCatalog').then((m) => ({ default: m.FormatCatalog })))
const Workbench = lazy(() => import('./components/Workbench').then((m) => ({ default: m.Workbench })))
const SeoPageView = lazy(() => import('./components/SeoPageView').then((m) => ({ default: m.SeoPageView })))

function BwbMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="4.2" height="18" rx="2.1" fill="currentColor" />
      <rect x="9" y="3" width="10.2" height="8" rx="4" fill="currentColor" />
      <rect x="9" y="13" width="12" height="8" rx="4" fill="currentColor" />
    </svg>
  )
}

function ConverterHome({ faqs }: { faqs: Faq[] }) {
  const [toolsOpen, setToolsOpen] = useState(() => typeof window !== 'undefined' && window.location.hash === '#tools')

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#tools') setToolsOpen(true)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <>
      <section className="pb-9 pt-8 sm:pb-12 sm:pt-12" aria-labelledby="main-heading">
        <div className="mb-7 text-center sm:mb-9">
          <h1 id="main-heading" className="text-[clamp(2.5rem,6.5vw,4.75rem)] font-medium leading-[0.98] tracking-[-0.045em]">Free file converter</h1>
          <p className="mt-4 text-base text-neutral-400">
            {CONVERSION_COUNT.toLocaleString('en-US')} conversions for images, video, audio, documents, and more.
          </p>
        </div>
        <FileConverter preferred={null} />
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-neutral-400">
          <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" /> Your files stay on your device.
        </p>
        <p className="mt-3 text-center text-sm"><Link to="/vectorizer/" className="underline underline-offset-4">Image vectorizer</Link> · <Link to={MULTI_PATH} className="underline underline-offset-4">Multi-format image converter</Link></p>
      </section>

      <FormatCatalog />

      <details
        id="tools"
        open={toolsOpen}
        onToggle={(e) => setToolsOpen(e.currentTarget.open)}
        className="mt-7 scroll-mt-20 border-y border-neutral-800 sm:mt-9"
      >
        <summary className="flex cursor-pointer items-center justify-between gap-3 py-4 text-sm font-medium text-neutral-300 hover:text-white">
          Text, data, color and unit tools <ChevronDown className="size-4" aria-hidden="true" />
        </summary>
        {toolsOpen && <Workbench />}
      </details>

      <FaqPillCloud faqs={faqs} headingId="converter-faq" className="mt-8 pt-6" />
    </>
  )
}

export function App() {
  const path = usePathname()
  const page = pageFor(path)
  const [menuOpen, setMenuOpen] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> } | null>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('bwb-theme') : null
    return saved === 'light' ? 'light' : 'dark'
  })

  const toggleTheme = () => {
    const root = document.documentElement
    root.classList.add('bwb-theme-switching')
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
    window.setTimeout(() => root.classList.remove('bwb-theme-switching'), 420)
  }

  useEffect(() => {
    setMenuOpen(false)
  }, [path])

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as unknown as { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> })
    }
    const onInstalled = () => setInstallPrompt(null)
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const res = await installPrompt.userChoice
    if (res.outcome === 'accepted') setInstallPrompt(null)
  }

  const handleShare = async () => {
    const url = window.location.href
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: page.h1, text: page.description, url })
        return
      } catch {
        // user cancelled or unsupported; fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 1500)
    } catch {
      // ignore clipboard restrictions
    }
  }

  useEffect(() => {
    const hasModelContext =
      (typeof navigator !== 'undefined' && 'modelContext' in navigator) ||
      (typeof document !== 'undefined' && 'modelContext' in document)
    if (!hasModelContext) return
    let cancelled = false
    let cleanup: (() => void) | undefined
    void import('./lib/webmcp').then(({ registerWebMcpTools }) => {
      if (!cancelled) cleanup = registerWebMcpTools({ onNavigate: navigate })
    })
    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [])

  useEffect(() => {
    const onHub = page.kind === 'home'
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (!onHub) {
          event.preventDefault()
          setMenuOpen((open) => !open)
        }
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return
      }
      if (event.key === 'm' || event.key === 'M') {
        event.preventDefault()
        setMenuOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [page.kind])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    window.localStorage.setItem('bwb-theme', theme)
  }, [theme])

  const [pinned, setPinned] = useState(false)

  useEffect(() => {
    setPinned(isToolPinned(page.path))
    applyHead(headFor(page))
    if (page.kind !== 'notFound') recordRecentTool(page.path, page.h1)
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [page])

  const isHub = page.kind === 'home'

  return (
    <div className={`relative z-10 text-neutral-100 ${isHub ? 'flex min-h-dvh flex-col sm:h-dvh sm:overflow-hidden' : 'min-h-screen overflow-x-clip'} ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink">Skip to content</a>
      <header className="relative z-30">
        <div className={`mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 ${isHub ? 'px-4 sm:px-8' : 'px-5 sm:px-8'}`}>
          <div className="flex h-full w-full items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 rounded text-[13.5px] font-medium tracking-[-0.02em] text-neutral-100">
            <BwbMark />
            <span className="sr-only min-[360px]:not-sr-only">builtwhilebroke</span>
          </Link>
          <nav aria-label="Site" className="flex items-center gap-3 text-[13px] text-neutral-400 sm:gap-4">
            {!isHub && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    togglePinnedTool(page.path, page.h1)
                    setPinned(isToolPinned(page.path))
                  }}
                  aria-pressed={pinned}
                  aria-label={pinned ? 'Unpin tool from menu' : 'Pin tool to menu'}
                  className={`inline-flex touch-manipulation select-none items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                    pinned
                      ? 'border-brand-accent/60 bg-brand-accent/15 text-brand-accent'
                      : 'border-neutral-800/80 bg-converter-surface/60 text-neutral-300 hover:border-neutral-700 hover:bg-converter-surface hover:text-neutral-100'
                  }`}
                >
                  <Pin className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{pinned ? 'Pinned' : 'Pin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  aria-label="Share this tool"
                  className="inline-flex touch-manipulation select-none items-center gap-1.5 rounded-full border border-neutral-800/80 bg-converter-surface/60 px-2.5 py-1 text-xs font-medium text-neutral-300 transition-colors hover:border-neutral-700 hover:bg-converter-surface hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  {copiedShare ? <Check className="size-3.5 text-emerald-400" aria-hidden="true" /> : <Share2 className="size-3.5 text-neutral-400" aria-hidden="true" />}
                  <span className="hidden sm:inline">{copiedShare ? 'Copied' : 'Share'}</span>
                </button>
              </>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex touch-manipulation select-none items-center gap-1.5 rounded-full border border-neutral-800/80 bg-converter-surface/60 px-3 py-1 text-xs font-medium text-neutral-300 transition-[border-color,color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-neutral-700 hover:bg-converter-surface hover:text-neutral-100 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <Menu className="size-3.5 text-neutral-400 transition-transform duration-200" aria-hidden="true" />
              <span>Menu</span>
              <kbd className="hidden size-4.5 place-items-center rounded border border-neutral-700/75 bg-neutral-800/90 font-mono text-[9.5px] text-neutral-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1.5px_0_#09090b] sm:grid">M</kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="grid size-8 touch-manipulation select-none place-items-center rounded-full text-neutral-400 transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-neutral-900/70 hover:text-neutral-100 active:scale-[0.92] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <span className={`grid place-items-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${theme === 'dark' ? 'rotate-0' : '-rotate-90'}`}>
                {theme === 'dark' ? (
                  <Sun className="size-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="size-3.5" aria-hidden="true" />
                )}
              </span>
            </button>
          </nav>
          </div>
        </div>
      </header>

      {menuOpen && (
        <Suspense fallback={null}>
          <MarkingMenu
            open={menuOpen}
            currentPath={path}
            onClose={() => setMenuOpen(false)}
            onNavigate={navigate}
            canInstall={Boolean(installPrompt)}
            onInstall={() => void handleInstall()}
          />
        </Suspense>
      )}

      <main id="main" key={isHub ? 'hub' : page.kind} className={isHub ? 'mx-auto flex min-h-0 w-full flex-1 flex-col lg:max-w-[calc(100vw-276px)] xl:max-w-none' : 'bwb-enter mx-auto max-w-[52rem] px-5 sm:px-8 lg:max-w-[min(52rem,calc(100vw-276px))] xl:max-w-[52rem]'}>
        <Suspense
          fallback={
            isHub ? null : (
              <div className="space-y-4 py-12" aria-busy="true" aria-label="Loading page">
                <div className="mx-auto h-10 w-64 animate-pulse rounded-lg bg-neutral-800/60" />
                <div className="h-56 animate-pulse rounded-2xl border border-neutral-800/70 bg-converter-surface/60" />
              </div>
            )
          }
        >
          {isHub ? (
            <BwbHub />
          ) : page.path === MULTI_PATH ? (
            <section className="py-12">
              <h1 className="text-center text-3xl font-medium tracking-tight">{page.h1}</h1>
              <p className="my-5 text-center text-sm text-neutral-400">{page.intro[0]}</p>
              <div className="rounded-2xl border border-neutral-800 bg-converter-surface p-5"><MultiExport /></div>
              <FaqPillCloud faqs={page.faqs} headingId="converter-faq" className="mt-8" />
            </section>
          ) : page.kind === 'index' ? (
            <ConverterHome faqs={page.faqs} />
          ) : page.kind === 'vectorizer' ? (
            <Vectorizer page={page} />
          ) : page.kind === 'devices' ? (
            <DeviceSuite page={page} />
          ) : page.kind === 'idTools' ? (
            <IdSuite page={page} />
          ) : page.kind === 'privacyTools' ? (
            <PrivacySuite page={page} />
          ) : page.kind === 'tools' ? (
            <ToolsSuite page={page} />
          ) : page.kind === 'pdfTools' ? (
            <PdfSuite page={page} />
          ) : page.kind === 'imageTools' ? (
            <ImageSuite page={page} />
          ) : page.kind === 'mediaTools' ? (
            <MediaSuite page={page} />
          ) : page.kind === 'financeTools' ? (
            <FinanceSuite page={page} />
          ) : page.kind === 'textTools' ? (
            <TextSuite page={page} />
          ) : page.kind === 'designTools' ? (
            <DesignSuite page={page} />
          ) : page.kind === 'dataTools' ? (
            <DataSuite page={page} />
          ) : page.kind === 'advertise' ? (
            <AdvertisePage page={page} />
          ) : page.kind === 'notFound' ? (
            <NotFoundPage page={page} />
          ) : (
            <SeoPageView page={page} />
          )}
        </Suspense>
      </main>

      <SideAdRails />

      {!isHub && (
      <footer className="mx-auto max-w-[52rem] px-5 pb-8 pt-6 text-xs text-neutral-400 sm:px-8">
        <div className="border-t border-neutral-800/70">
          <div className="grid gap-10 pb-8 pt-8 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="max-w-xs space-y-2.5">
              <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium tracking-[-0.02em] text-neutral-100">
                <BwbMark />
                <span>builtwhilebroke</span>
              </Link>
              <p className="text-xs leading-relaxed text-neutral-400">
                Local-first browser tools for files, PDFs, devices, and privacy. Zero uploads.
              </p>
            </div>

            <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-12">
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-neutral-100">Suites</p>
                <ul className="space-y-2">
                  <li><Link to="/" className="hover:text-white">Home</Link></li>
                  <li><Link to="/converter/" className="hover:text-white">All converters</Link></li>
                  <li><Link to="/pdf-tools/" className="hover:text-white">PDF tools</Link></li>
                  <li><Link to="/image-tools/" className="hover:text-white">Image tools</Link></li>
                  <li><Link to="/media-tools/" className="hover:text-white">Media tools</Link></li>
                  <li><Link to="/finance-tools/" className="hover:text-white">Finance tools</Link></li>
                  <li><Link to="/text-tools/" className="hover:text-white">Text tools</Link></li>
                  <li><Link to="/design-tools/" className="hover:text-white">Design tools</Link></li>
                  <li><Link to="/data-tools/" className="hover:text-white">Data tools</Link></li>
                  <li><Link to="/tools/" className="hover:text-white">Dev tools</Link></li>
                  <li><Link to="/devices/" className="hover:text-white">Device tests</Link></li>
                  <li><Link to="/id-tools/" className="hover:text-white">ID & exam prep</Link></li>
                  <li><Link to="/privacy-tools/" className="hover:text-white">Privacy suite</Link></li>
                </ul>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-neutral-100">Formats</p>
                <ul className="space-y-2">
                  <li><Link to="/format/png/" className="hover:text-white">PNG</Link></li>
                  <li><Link to="/format/jpg/" className="hover:text-white">JPG</Link></li>
                  <li><Link to="/format/pdf/" className="hover:text-white">PDF</Link></li>
                  <li><Link to="/format/mp4/" className="hover:text-white">MP4</Link></li>
                  <li><Link to="/format/mp3/" className="hover:text-white">MP3</Link></li>
                  <li><Link to="/converter/data/" className="hover:text-white">Data tools</Link></li>
                </ul>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-neutral-100">Legal</p>
                <ul className="space-y-2">
                  <li><Link to="/advertise/" className="hover:text-white">Advertise ($29/mo)</Link></li>
                  <li><Link to="/about/" className="hover:text-white">About</Link></li>
                  <li><Link to="/privacy/" className="hover:text-white">Privacy policy</Link></li>
                </ul>
              </div>
            </nav>
          </div>

          <Suspense fallback={<div className="h-28 border-t border-neutral-800/70 sm:h-40" />}>
            <FooterPixelWordmark />
          </Suspense>
        </div>
      </footer>
      )}
    </div>
  )
}

export default App
