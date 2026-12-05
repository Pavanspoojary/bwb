import { useEffect, useState } from 'react'
import { ChevronDown, CircleDot, LockKeyhole, Moon, Sun } from 'lucide-react'
import { BwbHub } from './components/BwbHub'
import { DeviceSuite } from './components/DeviceSuite'
import { IdSuite } from './components/IdSuite'
import { MarkingMenu } from './components/MarkingMenu'
import { PrivacySuite } from './components/PrivacySuite'
import { FileConverter } from './components/FileConverter'
import { FormatCatalog } from './components/FormatCatalog'
import { Workbench } from './components/Workbench'
import { SeoPageView } from './components/SeoPageView'
import { applyHead, headFor } from './lib/seo/meta'
import { usePathname, Link, navigate } from './lib/seo/router'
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
          <h1 id="main-heading" className="text-[clamp(2.5rem,6.5vw,4.75rem)] font-medium leading-[0.98] tracking-[-0.045em]">Free file converter</h1>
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
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('bwb-theme') : null
    return saved === 'dark' ? 'dark' : 'light'
  })

  useEffect(() => {
    setMenuOpen(false)
  }, [path])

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
    <div className={`min-h-screen bg-converter-ground text-neutral-100 ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink">Skip to content</a>
      <header className="sticky top-0 z-30 bg-converter-ground/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 rounded text-[13.5px] font-medium tracking-[-0.02em] text-neutral-100">
            <BwbMark />
            <span className="sr-only min-[360px]:not-sr-only">builtwhilebroke.</span>
          </Link>
          <nav aria-label="Site" className="flex items-center gap-4 text-[13px] text-neutral-400 sm:gap-6">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800/80 bg-converter-surface/60 px-3 py-1 text-xs font-medium text-neutral-300 transition-[border-color,color,background-color,transform] duration-150 ease-out hover:border-neutral-700 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <CircleDot className="size-3.5 text-neutral-400" aria-hidden="true" />
              <span>Menu</span>
              <kbd className="hidden rounded border border-neutral-700/80 px-1 font-mono text-[9.5px] text-neutral-500 sm:inline">M</kbd>
            </button>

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

            <Link
              to="/converter/"
              className="inline-flex items-center rounded-full bg-brand-accent px-4 py-1.5 text-xs font-medium tracking-[-0.01em] text-brand-ink transition-[background-color,transform] duration-150 ease-out hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              Start converting
            </Link>
          </nav>
        </div>
      </header>

      <MarkingMenu
        open={menuOpen}
        currentPath={path}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigate}
      />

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
