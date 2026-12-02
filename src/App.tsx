import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LockKeyhole, Moon, Sun } from 'lucide-react'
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

function BwbHub() {
  return (
    <section className="pb-12 pt-10 sm:pb-16 sm:pt-14" aria-labelledby="hub-heading">
      <div className="mb-10 max-w-2xl">
        <p className="mb-3 font-mono text-xs uppercase tracking-wider text-amber-300">BuiltWhileBroke</p>
        <h1 id="hub-heading" className="text-[clamp(2.25rem,6vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.045em]">
          Focused tools built in public.
        </h1>
        <p className="mt-4 text-base text-neutral-400">
          Fast, local-first web products with zero bloat. Pick a tool below to launch.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-neutral-800 bg-converter-surface p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-amber-300">01 / Live</span>
              <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                Product 01
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-neutral-100">All-Type File Converter</h2>
            <p className="text-sm leading-relaxed text-neutral-400">
              {CONVERSION_COUNT.toLocaleString('en-US')} local conversions across images, video, audio, documents, spreadsheets, data, archives, and 3D meshes.
            </p>
          </div>
          <div className="space-y-3 border-t border-neutral-800 pt-4">
            <Link
              to="/converter/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-300 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition-colors hover:bg-amber-200"
            >
              Open Converter →
            </Link>
            <div className="flex flex-wrap gap-2 text-xs text-neutral-400">
              <Link to="/convert/png-to-jpg/" className="hover:text-amber-200">PNG to JPG</Link>
              <span>·</span>
              <Link to="/convert/pdf-to-png/" className="hover:text-amber-200">PDF to PNG</Link>
              <span>·</span>
              <Link to="/convert/mp4-to-mp3/" className="hover:text-amber-200">MP4 to MP3</Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 rounded-xl border border-neutral-800/70 bg-neutral-900/30 p-6">
          <div className="space-y-3">
            <span className="font-mono text-xs text-neutral-500">02 / Queued</span>
            <h2 className="text-xl font-semibold tracking-tight text-neutral-300">Next BWB Product</h2>
            <p className="text-sm leading-relaxed text-neutral-400">
              More single-purpose developer and creator utilities are on the way under BuiltWhileBroke.
            </p>
          </div>
          <div className="border-t border-neutral-800/70 pt-4 text-xs font-mono text-neutral-500">
            In development
          </div>
        </div>
      </div>
    </section>
  )
}

function ConverterHome() {
  return (
    <>
      <section className="pb-9 pt-8 sm:pb-12 sm:pt-12" aria-labelledby="main-heading">
        <div className="mb-7 text-center sm:mb-9">
          <h1 id="main-heading" className="text-[clamp(2.5rem,7vw,4.25rem)] font-semibold leading-none tracking-[-0.055em]">Free file converter</h1>
          <p className="mt-4 text-base text-neutral-400">
            {CONVERSION_COUNT.toLocaleString('en-US')} live conversions for images, video, audio, documents, spreadsheets, data, email, archives, subtitles and 3D meshes.
          </p>
        </div>
        <FileConverter preferred={null} />
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-neutral-400">
          <LockKeyhole className="size-3.5 shrink-0 text-amber-300" aria-hidden="true" /> Your files never leave your device.
        </p>
      </section>

      <section aria-labelledby="popular-heading" className="border-t border-neutral-800 pt-7 sm:pt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="popular-heading" className="text-xl font-semibold tracking-tight">Popular conversions</h2>
          <Link to="/converter/" className="text-sm text-amber-200 hover:underline">All converters →</Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {POPULAR_PAIRS.map((pair) => (
            <li key={pair.slug}>
              <Link
                to={pairPath(pair.source, pair.target)}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-converter-surface px-3 py-2.5 text-sm text-neutral-200 transition-colors hover:border-amber-300/60 hover:text-amber-200"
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
              <Link to={categoryPath(category)} className="inline-block rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-amber-200">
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
    return saved === 'light' ? 'light' : 'dark'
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

  return (
    <div className={`min-h-screen bg-converter-ground text-neutral-100 ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-amber-300 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-neutral-950">Skip to content</a>
      <header className="border-b border-neutral-800/80">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2 rounded text-sm font-semibold">
            <span className="text-amber-300"><BwbMark /></span>
            BuiltWhileBroke
          </Link>
          <nav aria-label="Site" className="flex items-center gap-3 text-sm font-medium text-neutral-300 sm:gap-5">
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-converter-surface px-3 py-1.5 text-xs font-medium text-neutral-200 transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-neutral-700 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <span>Products</span>
                <ChevronDown
                  className={`size-3.5 text-amber-300 transition-transform duration-150 ${menuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="BuiltWhileBroke products"
                  className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-xl border border-neutral-800 bg-converter-surface p-1.5 shadow-xl"
                >
                  <Link
                    to="/converter/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100">All-Type Converter</span>
                      <span className="rounded bg-amber-300/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">Live</span>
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
                        className="rounded-md px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-900 hover:text-amber-200"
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
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-converter-surface px-2.5 py-1.5 text-xs font-medium text-neutral-300 transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-neutral-700 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="size-3.5 text-amber-300" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="size-3.5 text-amber-300" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            <Link to="/converter/" className="hidden rounded py-2 hover:text-white sm:inline">Converter</Link>
            <Link to="/about/" className="rounded py-2 hover:text-white">About</Link>
          </nav>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-[52rem] px-5 sm:px-8">
        {page.kind === 'home' ? (
          <BwbHub />
        ) : page.kind === 'index' ? (
          <ConverterHome />
        ) : (
          <SeoPageView page={page} />
        )}
      </main>

      <footer className="mx-auto max-w-[52rem] px-5 pb-8 pt-6 text-xs text-neutral-400 sm:px-8">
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
