import { ArrowDownRight, Cpu, FileCode2, Image as ImageIcon, Layers, ShieldCheck, Zap } from 'lucide-react'
import { ConverterStage } from './components/ConverterStage'
import { Workbench } from './components/Workbench'

function BwbMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="4" stroke="#f59e0b" strokeWidth="1.5" />
      <path d="M6 7h5.5a2 2 0 0 1 0 4H6V7Zm0 4h6a2 2 0 0 1 0 4H6v-4Z" fill="#f4f4f5" />
    </svg>
  )
}

export function App() {
  return (
    <div id="top" className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-30 border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="#top"
              className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded"
            >
              <BwbMark />
              <span>BuiltWhileBroke</span>
            </a>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-2.5 py-0.5 text-[11px] font-mono text-neutral-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              01 / All-Type Converter
            </span>
          </div>

          <nav className="flex items-center gap-4 text-xs font-medium text-neutral-400">
            <a
              href="#workbench"
              className="hover:text-neutral-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded px-1.5 py-1"
            >
              Workbench
            </a>
            <a
              href="#capabilities"
              className="hidden sm:inline-block hover:text-neutral-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded px-1.5 py-1"
            >
              Formats
            </a>
            <a
              href="#hub"
              className="hidden sm:inline-block hover:text-neutral-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded px-1.5 py-1"
            >
              Hub
            </a>
            <a
              href="#workbench"
              className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <span>Open Tool</span>
              <ArrowDownRight className="w-3.5 h-3.5" />
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 sm:pt-16 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-xs font-mono text-neutral-300">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Product 01 · Local-first</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-neutral-100 leading-[1.08]">
                Convert any file. Zero uploads.
              </h1>

              <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-md">
                Images, structured data, encodings, colors, and units converted directly in your
                browser.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#workbench"
                  className="inline-flex items-center gap-2 rounded-md bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <span>Start Converting</span>
                  <ArrowDownRight className="w-4 h-4" />
                </a>
                <a
                  href="#capabilities"
                  className="inline-flex items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm font-medium text-neutral-200 transition-[background-color,border-color,transform] duration-150 hover:bg-neutral-800 hover:border-neutral-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
                >
                  <span>Formats</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-hidden">
              <ConverterStage />
            </div>
          </div>
        </section>

        <Workbench />

        <section id="capabilities" className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className="mb-6">
            <p className="text-xs font-mono uppercase tracking-wider text-amber-400 mb-2">
              Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-100">
              Built for speed, not ads
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-xl border border-neutral-800 bg-neutral-900/90 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-400">
                  <Cpu className="w-4 h-4" />
                  <span>Browser-native execution</span>
                </div>
                <h3 className="text-xl font-semibold tracking-tight text-neutral-100">
                  Canvas, Web Crypto, and DOMParser on your hardware
                </h3>
                <p className="text-sm text-neutral-400 max-w-xl">
                  Every image re-encode, SHA digest, and schema transform runs in-memory on your
                  CPU.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-neutral-800/80">
                {[
                  { k: 'Images', v: 'WebP / PNG / JPEG' },
                  { k: 'Data', v: 'JSON / YAML / CSV' },
                  { k: 'Crypto', v: 'SHA-256 / SHA-512' },
                  { k: 'Color', v: 'OKLCH / WCAG' },
                ].map((item) => (
                  <div key={item.k} className="rounded-lg border border-neutral-800 bg-neutral-950/80 p-3">
                    <div className="text-[11px] font-mono text-neutral-400">{item.k}</div>
                    <div className="text-xs font-medium text-neutral-200 mt-1">{item.v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between divide-y divide-neutral-800/80 border-y border-neutral-800/80 py-2">
              <div className="py-4 space-y-1.5">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-neutral-100">Batch image pipeline</h3>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Drop PNG, SVG, or JPEG files, cap max width, tune quality, and download immediately.
                </p>
              </div>
              <div className="py-4 space-y-1.5">
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-neutral-100">6-way schema bridge</h3>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Translate JSON, YAML, CSV, TSV, XML, and .ENV in real time with file export.
                </p>
              </div>
            </div>

            <div
              id="hub"
              className="lg:col-span-3 rounded-lg border border-neutral-800/70 bg-neutral-900/40 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-400">
                  <Layers className="w-4 h-4" />
                  <span>BuiltWhileBroke Hub</span>
                </div>
                <p className="text-sm text-neutral-300">
                  A growing suite of zero-bloat web utilities. All-Type Converter is product 01.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                  <Zap className="w-3.5 h-3.5" />
                  01 · All-Type Converter
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-xs font-mono text-neutral-400">
                  02 · Next utility queued
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-800/80 py-8 mt-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <BwbMark />
            <span className="text-neutral-200 font-medium">BuiltWhileBroke</span>
            <span>·</span>
            <span>All-Type Converter</span>
          </div>
          <p className="font-mono">100% client-side execution · Zero tracking</p>
        </div>
      </footer>
    </div>
  )
}

export default App
