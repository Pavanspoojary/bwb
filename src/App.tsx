import { useEffect, useState } from 'react'
import { ChevronDown, LockKeyhole } from 'lucide-react'
import { BwbHub } from './components/BwbHub'
import { SidebarNav } from './components/SidebarNav'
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('bwb-theme') : null
    return saved === 'dark' ? 'dark' : 'light'
  })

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
    <div className={`min-h-screen bg-converter-ground text-neutral-100 lg:flex ${theme === 'dark' ? 'scheme-dark' : 'scheme-light'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink">Skip to content</a>

      <SidebarNav
        currentPath={path}
        theme={theme}
        onToggleTheme={setTheme}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="min-w-0 flex-1">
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
    </div>
  )
}

export default App
