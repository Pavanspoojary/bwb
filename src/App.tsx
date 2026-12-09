import { Suspense, lazy, useEffect, useState } from 'react'
import { ChevronDown, LockKeyhole, Menu, Moon, Sun } from 'lucide-react'
import { BwbHub } from './components/BwbHub'
import { applyHead, headFor } from './lib/seo/meta'
import { usePathname, Link, navigate } from './lib/seo/router'
import { pageFor } from './lib/seo/pages'
import { CONVERSION_COUNT } from './lib/converters/file-formats'
import imageMagickNotice from '../node_modules/@imagemagick/magick-wasm/NOTICE?url'
import imageTracerLicense from '../node_modules/imagetracerjs/LICENSE?url'
import imageMagickLicense from '../node_modules/@imagemagick/magick-wasm/LICENSE?url'

import sheetJsLicense from '../node_modules/xlsx/LICENSE?url'

const DeviceSuite = lazy(() => import('./components/DeviceSuite').then((m) => ({ default: m.DeviceSuite })))
const IdSuite = lazy(() => import('./components/IdSuite').then((m) => ({ default: m.IdSuite })))
const MarkingMenu = lazy(() => import('./components/MarkingMenu').then((m) => ({ default: m.MarkingMenu })))
const PdfSuite = lazy(() => import('./components/PdfSuite').then((m) => ({ default: m.PdfSuite })))
const PrivacySuite = lazy(() => import('./components/PrivacySuite').then((m) => ({ default: m.PrivacySuite })))
const ToolsSuite = lazy(() => import('./components/ToolsSuite').then((m) => ({ default: m.ToolsSuite })))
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

function ConverterHome() {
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
        <p className="mt-3 text-center text-sm"><Link to="/vectorizer/" className="underline underline-offset-4">Image vectorizer</Link></p>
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
        <Workbench />
      </details>
    </>
  )
}

export function App() {
  const path = usePathname()
  const page = pageFor(path)
  const [menuOpen, setMenuOpen] = useState(false)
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
    function onKeyDown(event: KeyboardEvent) {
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
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    window.localStorage.setItem('bwb-theme', theme)
  }, [theme])

  useEffect(() => {
    applyHead(headFor(page))
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [page])

  const isHub = page.kind === 'home'

  return (
    <div className={`relative z-10 min-h-screen text-neutral-100 ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-neutral-800/40 bg-converter-ground/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 rounded text-[13.5px] font-medium tracking-[-0.02em] text-neutral-100">
            <BwbMark />
            <span className="sr-only min-[360px]:not-sr-only">builtwhilebroke</span>
          </Link>
          <nav aria-label="Site" className="flex items-center gap-4 text-[13px] text-neutral-400 sm:gap-6">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex touch-manipulation select-none items-center gap-1.5 rounded-full border border-neutral-800/80 bg-converter-surface/60 px-3 py-1 text-xs font-medium text-neutral-300 transition-[border-color,color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-neutral-700 hover:bg-converter-surface hover:text-neutral-100 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <Menu className="size-3.5 text-neutral-400 transition-transform duration-200" aria-hidden="true" />
              <span>Menu</span>
              <kbd className="hidden rounded border border-neutral-700/80 px-1 font-mono text-[9.5px] text-neutral-500 sm:inline">M</kbd>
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
      </header>

      {menuOpen && (
        <Suspense fallback={null}>
          <MarkingMenu
            open={menuOpen}
            currentPath={path}
            onClose={() => setMenuOpen(false)}
            onNavigate={navigate}
          />
        </Suspense>
      )}

      <main id="main" className={isHub ? undefined : 'mx-auto max-w-[52rem] px-5 sm:px-8'}>
        <Suspense fallback={isHub ? null : <div className="py-16 text-center text-xs text-neutral-500">Loading...</div>}>
          {isHub ? (
            <BwbHub />
          ) : page.kind === 'index' ? (
            <ConverterHome />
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
          ) : (
            <SeoPageView page={page} />
          )}
        </Suspense>
      </main>

      <footer className={`mx-auto px-5 pb-8 pt-6 text-xs text-neutral-400 sm:px-8 ${isHub ? 'max-w-6xl' : 'max-w-[52rem]'}`}>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2 border-t border-neutral-800 pt-4">
          <Link to="/" className="hover:text-white">Home</Link>
          <Link to="/converter/" className="hover:text-white">All converters</Link>
          <Link to="/devices/" className="hover:text-white">Device tests</Link>
          <Link to="/id-tools/" className="hover:text-white">ID & exam prep</Link>
          <Link to="/privacy-tools/" className="hover:text-white">Privacy suite</Link>
          <Link to="/pdf-tools/" className="hover:text-white">PDF tools</Link>
          <Link to="/tools/" className="hover:text-white">Dev tools</Link>
          <Link to="/format/png/" className="hover:text-white">PNG</Link>
          <Link to="/format/jpg/" className="hover:text-white">JPG</Link>
          <Link to="/format/pdf/" className="hover:text-white">PDF</Link>
          <Link to="/format/mp4/" className="hover:text-white">MP4</Link>
          <Link to="/format/mp3/" className="hover:text-white">MP3</Link>
          <Link to="/converter/data/" className="hover:text-white">Data tools</Link>
          <Link to="/about/" className="hover:text-white">About</Link>
          <Link to="/privacy/" className="hover:text-white">Privacy</Link>
        </nav>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <span>BuiltWhileBroke · local-first file tools</span>
          <details>
            <summary className="cursor-pointer hover:text-white">Open-source licenses</summary>
            <ul className="mt-3 space-y-2">
              <li className="flex flex-wrap gap-2"><a className="underline" href={imageMagickLicense}>ImageMagick license</a><a className="underline" href={imageMagickNotice}>Notices</a></li>
              <li><a className="underline" href={imageTracerLicense}>ImageTracerJS (Unlicense)</a></li>
              <li><a className="underline" href={sheetJsLicense}>SheetJS CE (Apache-2.0)</a></li>
              <li><a className="underline" href="https://github.com/ofk/libarchive-wasm/tree/v1.2.0">libarchive WebAssembly source</a></li>
              <li className="flex flex-wrap gap-2">
                <a className="underline" href="/ffmpeg-core-gpl-2.0.txt">FFmpeg WebAssembly core license</a>
                <a className="underline" href="https://github.com/ffmpegwasm/ffmpeg.wasm/tree/c3a763857c5e615ae8674715ad5e4f63ff469e9d">Core 0.12.10 source and build scripts</a>
              </li>
              <li className="flex flex-wrap gap-2"><a className="underline" href="https://mozilla.github.io/pdf.js/">PDF.js (Apache-2.0)</a></li>
            </ul>
          </details>
        </div>
      </footer>
    </div>
  )
}

export default App
