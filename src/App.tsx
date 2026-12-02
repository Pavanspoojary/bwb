import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LockKeyhole, Moon, Sun } from 'lucide-react'
import { BwbHub } from './components/BwbHub'
import { FileConverter } from './components/FileConverter'
import { FormatCatalog } from './components/FormatCatalog'
import { Workbench } from './components/Workbench'
import { SeoPageView } from './components/SeoPageView'
import { applyHead, headFor } from './lib/seo/meta'
import { usePathname, Link } from './lib/seo/router'
import { PAIRS, categoryPath, pairPath, pageFor } from './lib/seo/pages'
import { CATEGORY_COPY } from './lib/seo/copy'
import { CONVERSION_COUNT, FILE_CATEGORIES, formatLabel } from './lib/converters/file-formats'
import imageMagickNotice from '../node_modules/@imagemagick/magick-wasm/NOTICE?url'
import imageMagickLicense from '../node_modules/@imagemagick/magick-wasm/LICENSE?url'

function BwbMark() {
  return <img src="/bwb-mark.svg" width="23" height="23" alt="" aria-hidden="true" />
}

const POPULAR_PAIRS = PAIRS
  .filter((pair) => ['png-to-jpg', 'heic-to-jpg', 'pdf-to-png', 'pdf-to-txt', 'mp4-to-mp3', 'mov-to-mp4', 'wav-to-mp3', 'docx-to-txt', 'xlsx-to-csv', 'csv-to-json', 'json-to-yaml', 'epub-to-md', 'srt-to-vtt', 'obj-to-stl', 'png-to-pdf', 'webp-to-png', 'svg-to-png', 'zip-to-tar'].includes(pair.slug))
  .slice(0, 12)

function ConverterHome() {
  return (
    <>
      <section className="pb-9 pt-8 sm:pb-12 sm:pt-12" aria-labelledby="main-heading">
        <div className="mb-7 text-center sm:mb-9">
          <h1 id="main-heading" className="text-[clamp(2.75rem,7vw,5.5rem)] font-bold leading-[0.94] tracking-[-0.06em] [word-spacing:0.035em]">Free file converter</h1>
          <p className="mt-4 text-base text-neutral-400">
            {CONVERSION_COUNT.toLocaleString('en-US')} conversions for images, video, audio, documents, and more.
          </p>
        </div>
        <FileConverter preferred={null} />
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-neutral-400">
          <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" /> Your files stay on your device.
        </p>
      </section>

      <section aria-labelledby="popular-heading" className="border-t border-neutral-800 pt-7 sm:pt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="popular-heading" className="text-xl font-semibold tracking-tight">Popular conversions</h2>
          <Link to="/converter/" className="text-sm text-brand-signal hover:underline">All converters →</Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {POPULAR_PAIRS.map((pair) => (
            <li key={pair.slug}>
              <Link
                to={pairPath(pair.source, pair.target)}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-converter-surface px-3 py-2.5 text-sm text-neutral-200 transition-colors hover:border-brand-signal/60 hover:text-brand-signal"
              >
                <span className="truncate">{formatLabel(pair.source)} <span className="text-neutral-500">to</span> {formatLabel(pair.target)}</span>
                <span aria-hidden="true" className="text-neutral-600">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {FILE_CATEGORIES.map((category) => (
            <li key={category}>
              <Link to={categoryPath(category)} className="inline-block rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-brand-signal">
                {CATEGORY_COPY[category].label} converter
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <FormatCatalog />

      <details id="tools" className="mt-7 scroll-mt-6 border-y border-neutral-800 sm:mt-9">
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
  const menuRef = useRef<HTMLDivElement>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('bwb-theme') : null
    return saved === 'dark' ? 'dark' : 'light'
  })

  useEffect(() => {
    setMenuOpen(false)
  }, [path])

  useEffect(() => {
    if (!menuOpen) return
    function onPointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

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
    <div className={`min-h-screen bg-converter-ground text-neutral-100 ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink">Skip to content</a>
      <header className="site-header border-b border-neutral-800">
        <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2 rounded text-sm font-semibold">
            <span className="text-brand-signal"><BwbMark /></span>
            <span className="sr-only min-[360px]:not-sr-only">BuiltWhileBroke</span>
          </Link>
          <nav aria-label="Site" className="flex items-center gap-3 text-sm font-medium text-neutral-300 sm:gap-5">
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-converter-surface px-3 py-1.5 text-xs font-medium text-neutral-200 transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-neutral-700 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <span>Products</span>
                <ChevronDown
                  className={`size-3.5 text-brand-signal transition-transform duration-150 ${menuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="BuiltWhileBroke products"
                  className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-xl border border-neutral-800 bg-converter-surface p-1.5 shadow-xl max-md:right-auto max-md:left-1/2 max-md:-translate-x-1/2"
                >
                  <Link
                    to="/converter/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100">All-Type Converter</span>
                      <span className="rounded bg-brand-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-signal">Live</span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">Images, video, audio, docs & data</p>
                  </Link>

                  <div className="my-1.5 border-t border-neutral-800" />
                  <p className="px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">Categories</p>

                  <div className="grid grid-cols-2 gap-0.5">
                    {[
                      { label: 'Images', to: '/converter/images/' },
                      { label: 'Video', to: '/converter/video/' },
                      { label: 'Audio', to: '/converter/audio/' },
                      { label: 'Documents', to: '/converter/documents/' },
                      { label: 'Data', to: '/converter/data/' },
                      { label: 'Archives', to: '/converter/archives/' },
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="rounded-md px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-900 hover:text-brand-signal"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>

                  <div className="my-1.5 border-t border-neutral-800" />
                  <div className="px-3 py-2 text-xs text-neutral-500">
                    02 · Next product coming soon
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-converter-surface px-2.5 py-1.5 text-xs font-medium text-neutral-300 transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-neutral-700 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="size-3.5 text-brand-signal" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="size-3.5 text-brand-signal" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            <Link to="/converter/" className="hidden rounded py-2 hover:text-white md:inline">Converter</Link>
            <Link to="/about/" className="rounded py-2 hover:text-white">About</Link>
          </nav>
        </div>
      </header>

      <main id="main" className={isHub ? undefined : 'mx-auto max-w-[52rem] px-5 sm:px-8'}>
        {isHub ? (
          <BwbHub />
        ) : page.kind === 'index' ? (
          <ConverterHome />
        ) : (
          <SeoPageView page={page} />
        )}
      </main>

      <footer className={`mx-auto px-5 pb-8 pt-6 text-xs text-neutral-400 sm:px-8 ${isHub ? 'max-w-6xl' : 'max-w-[52rem]'}`}>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2 border-t border-neutral-800 pt-4">
          <Link to="/" className="hover:text-white">Home</Link>
          <Link to="/converter/" className="hover:text-white">All converters</Link>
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
              <li className="flex flex-wrap gap-2"><a className="underline" href="https://mozilla.github.io/pdf.js/">PDF.js (Apache-2.0)</a></li>
            </ul>
          </details>
        </div>
      </footer>
    </div>
  )
}

export default App
