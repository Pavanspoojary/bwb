import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LockKeyhole, Moon, Sun } from 'lucide-react'
import { BwbHub } from './components/BwbHub'
import { DeviceSuite } from './components/DeviceSuite'
import { IdSuite } from './components/IdSuite'
import { PrivacySuite } from './components/PrivacySuite'
import { FileConverter } from './components/FileConverter'
import { FormatCatalog } from './components/FormatCatalog'
import { Workbench } from './components/Workbench'
import { SeoPageView } from './components/SeoPageView'
import { applyHead, headFor } from './lib/seo/meta'
import { usePathname, Link } from './lib/seo/router'
import { pageFor } from './lib/seo/pages'
import { CONVERSION_COUNT } from './lib/converters/file-formats'
import imageMagickNotice from '../node_modules/@imagemagick/magick-wasm/NOTICE?url'
import imageMagickLicense from '../node_modules/@imagemagick/magick-wasm/LICENSE?url'

function BwbMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
      <path
        fill="currentColor"
        d="M10.5 10.5a1.5 1.5 0 0 1 1.5-1.5h5a3.5 3.5 0 0 1 2.4 6.05A3.75 3.75 0 0 1 17.25 23H12a1.5 1.5 0 0 1-1.5-1.5v-11Zm2.8 1.3v2.9h3.4a1.45 1.45 0 1 0 0-2.9h-3.4Zm0 5.4v3.2h3.75a1.6 1.6 0 1 0 0-3.2H13.3Z"
      />
    </svg>
  )
}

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
  const closeTimer = useRef<number | null>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('bwb-theme') : null
    return saved === 'dark' ? 'dark' : 'light'
  })

  const openMenu = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    setMenuOpen(true)
  }

  const scheduleCloseMenu = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setMenuOpen(false), 140)
  }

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
      <header className="sticky top-0 z-30 bg-converter-ground/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 rounded text-sm font-semibold tracking-tight text-neutral-100">
            <BwbMark />
            <span className="sr-only min-[360px]:not-sr-only">builtwhilebroke.</span>
          </Link>
          <nav aria-label="Site" className="flex items-center gap-4 text-[13px] text-neutral-400 sm:gap-6">
            <div
              ref={menuRef}
              className="relative"
              onMouseEnter={openMenu}
              onMouseLeave={scheduleCloseMenu}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex items-center gap-1 rounded py-1.5 text-neutral-400 transition-colors duration-150 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <span>Products</span>
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ease-out ${menuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <div
                role="menu"
                aria-label="BuiltWhileBroke products"
                aria-hidden={!menuOpen}
                className={`absolute right-0 top-full z-30 mt-2 w-68 origin-top-right overflow-hidden rounded-2xl border border-neutral-800 bg-converter-surface p-1.5 shadow-2xl transition-[opacity,transform] duration-200 ease-out max-md:right-auto max-md:left-1/2 max-md:origin-top max-md:-translate-x-1/2 ${
                  menuOpen
                    ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                    : 'pointer-events-none -translate-y-1.5 scale-[0.97] opacity-0'
                }`}
              >
                  <Link
                    to="/converter/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100">All-Type Converter</span>
                      <span className="rounded bg-brand-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-signal">01</span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">Images, video, audio, docs & data</p>
                  </Link>

                  <Link
                    to="/devices/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 block rounded-lg px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100">Device Testing Suite</span>
                      <span className="rounded bg-brand-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-signal">02</span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">Keyboard, mouse, mic, cam & screen</p>
                  </Link>

                  <Link
                    to="/id-tools/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 block rounded-lg px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100">ID & Exam Prep</span>
                      <span className="rounded bg-brand-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-signal">03</span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">Passport photo, signature, KB & visa</p>
                  </Link>

                  <Link
                    to="/privacy-tools/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 block rounded-lg px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-100">Privacy & Security</span>
                      <span className="rounded bg-brand-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-signal">04</span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">EXIF, redaction, blur, AES & PDF lock</p>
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
                  <Link
                    to="/about/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-md px-3 py-2 text-xs text-neutral-300 transition-colors hover:bg-neutral-900 hover:text-brand-signal"
                  >
                    About BuiltWhileBroke
                  </Link>
              </div>
            </div>

            <Link to="/converter/" className="hidden rounded py-1.5 transition-colors hover:text-neutral-100 md:inline">Converter</Link>
            <Link to="/devices/" className="hidden rounded py-1.5 transition-colors hover:text-neutral-100 md:inline">Devices</Link>
            <Link to="/id-tools/" className="hidden rounded py-1.5 transition-colors hover:text-neutral-100 lg:inline">ID Prep</Link>
            <Link to="/privacy-tools/" className="hidden rounded py-1.5 transition-colors hover:text-neutral-100 lg:inline">Privacy</Link>
            <Link to="/about/" className="hidden rounded py-1.5 transition-colors hover:text-neutral-100 sm:inline">About</Link>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="grid size-8 place-items-center rounded-full text-neutral-400 transition-colors duration-150 hover:bg-neutral-900 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              {theme === 'dark' ? (
                <Sun className="size-3.5" aria-hidden="true" />
              ) : (
                <Moon className="size-3.5" aria-hidden="true" />
              )}
            </button>

            <div className="relative">
              <Link
                to="/converter/"
                className="inline-flex items-center rounded-full bg-brand-accent px-4 py-1.5 text-xs font-medium text-brand-ink transition-[background-color,transform] duration-150 ease-out hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                Start converting
              </Link>
              {isHub && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 top-full mt-2 hidden items-center gap-1.5 text-neutral-400 lg:flex"
                >
                  <span className="font-hand text-base whitespace-nowrap -rotate-3">Just give it a try</span>
                  <svg width="26" height="20" viewBox="0 0 26 20" fill="none" className="bwb-draw-arrow -mt-2 text-neutral-400">
                    <path d="M2 16C10 15 18 11 22 3M22 3L17 4M22 3L23 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main id="main" className={isHub ? undefined : 'mx-auto max-w-[52rem] px-5 sm:px-8'}>
        {isHub ? (
          <BwbHub />
        ) : page.kind === 'index' ? (
          <ConverterHome />
        ) : page.kind === 'devices' ? (
          <DeviceSuite page={page} />
        ) : page.kind === 'idTools' ? (
          <IdSuite page={page} />
        ) : page.kind === 'privacyTools' ? (
          <PrivacySuite page={page} />
        ) : (
          <SeoPageView page={page} />
        )}
      </main>

      <footer className={`mx-auto px-5 pb-8 pt-6 text-xs text-neutral-400 sm:px-8 ${isHub ? 'max-w-6xl' : 'max-w-[52rem]'}`}>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2 border-t border-neutral-800 pt-4">
          <Link to="/" className="hover:text-white">Home</Link>
          <Link to="/converter/" className="hover:text-white">All converters</Link>
          <Link to="/devices/" className="hover:text-white">Device tests</Link>
          <Link to="/id-tools/" className="hover:text-white">ID & exam prep</Link>
          <Link to="/privacy-tools/" className="hover:text-white">Privacy suite</Link>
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
