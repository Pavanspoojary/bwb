import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LockKeyhole, Moon, Sun } from 'lucide-react'
import { FileConverter, type PreferredFormat } from './components/FileConverter'
import { FormatCatalog } from './components/FormatCatalog'
import { Workbench } from './components/Workbench'
import { CONVERSION_COUNT } from './lib/converters/file-formats'
import { CATALOG_EXTENSION_COUNT } from './lib/converters/catalog'
import imageMagickNotice from '../node_modules/@imagemagick/magick-wasm/NOTICE?url'
import imageMagickLicense from '../node_modules/@imagemagick/magick-wasm/LICENSE?url'

function BwbMark() {
  return (
    <svg width="23" height="23" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 7h5.5a2 2 0 1 1 0 4H6V7Zm0 4h6a2 2 0 1 1 0 4H6v-4Z" fill="var(--color-neutral-100)" />
    </svg>
  )
}

export function App() {
  const [preferred, setPreferred] = useState<PreferredFormat | null>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('bwb-theme') : null
    return saved === 'light' ? 'light' : 'dark'
  })
  const tools = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    window.localStorage.setItem('bwb-theme', theme)
  }, [theme])

  function pickConversion(pair: PreferredFormat) {
    setPreferred(pair)
    const converter = document.getElementById('workbench')
    converter?.scrollIntoView({ block: 'center' })
    converter?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }

  return (
    <div id="top" className={`min-h-screen bg-converter-ground text-neutral-100 ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <header className="border-b border-neutral-800/80">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2 rounded text-sm font-semibold">
            <span className="text-amber-300"><BwbMark /></span>
            BuiltWhileBroke
          </a>
          <nav aria-label="Site" className="flex items-center gap-4 text-sm font-medium text-neutral-300 sm:gap-7">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-converter-surface px-2.5 py-1.5 text-xs font-medium text-neutral-300 transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-neutral-700 hover:text-neutral-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="size-3.5 text-amber-300" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="size-3.5 text-amber-300" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
            <a href="#capabilities" className="rounded py-2 hover:text-white">Formats</a>
            <a href="#tools" onClick={() => { if (tools.current) tools.current.open = true }} className="rounded py-2 hover:text-white">Tools</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[52rem] px-5 sm:px-8">
        <section className="pb-9 pt-12 sm:pb-12 sm:pt-18" aria-labelledby="main-heading">
          <div className="mb-7 text-center sm:mb-9">
            <h1 id="main-heading" className="text-[clamp(2.5rem,7vw,4.25rem)] font-semibold leading-none tracking-[-0.055em]">File converter</h1>
            <p className="mt-4 text-base text-neutral-400">
              {CONVERSION_COUNT.toLocaleString('en-US')} live conversions for images, video, audio, documents, spreadsheets, data, email, archives, subtitles and 3D meshes.
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              {CATALOG_EXTENSION_COUNT.toLocaleString('en-US')} extensions indexed — every format in the catalog is recognised, and the ones marked live convert on your device.
            </p>
          </div>
          <FileConverter preferred={preferred} />
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-neutral-400">
            <LockKeyhole className="size-3.5 shrink-0 text-amber-300" aria-hidden="true" /> Your files stay on your device.
          </p>
        </section>

        <FormatCatalog onPick={pickConversion} />

        <details id="tools" ref={tools} className="mt-7 scroll-mt-6 border-y border-neutral-800 sm:mt-9">
          <summary className="flex cursor-pointer items-center justify-between gap-3 py-4 text-sm font-medium text-neutral-300 hover:text-white">
            Text, data, color and unit tools <ChevronDown className="size-4" aria-hidden="true" />
          </summary>
          <Workbench />
        </details>
      </main>

      <footer className="mx-auto flex max-w-[52rem] flex-wrap items-start justify-between gap-3 px-5 pb-8 pt-6 text-xs text-neutral-400 sm:px-8">
        <span>BuiltWhileBroke</span>
        <details>
          <summary className="cursor-pointer hover:text-white">Open-source licenses</summary>
          <ul className="mt-3 space-y-2">
            <li className="flex flex-wrap gap-2"><a className="underline" href={imageMagickLicense}>ImageMagick license</a><a className="underline" href={imageMagickNotice}>Notices</a></li>
            <li className="flex flex-wrap gap-2"><a className="underline" href="https://mozilla.github.io/pdf.js/">PDF.js (Apache-2.0)</a></li>
          </ul>
        </details>
      </footer>
    </div>
  )
}

export default App
