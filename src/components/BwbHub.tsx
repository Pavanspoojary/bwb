import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Gamepad2,
  Keyboard,
  LockKeyhole,
  FileCode2,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Mic,
  Monitor,
  Music,
  Palette,
  ScanFace,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { Link } from '../lib/seo/router'
import { CONVERSION_COUNT } from '../lib/converters/file-formats'
import { Badge, Bar, Collapse, Roll, Stage, Window, type Act } from '../kit'
import './BwbHub.css'

type ToolFilter = 'all' | 'pdf' | 'image' | 'video' | 'audio' | 'data' | 'hardware' | 'id' | 'privacy'

interface HubTool {
  id: string
  title: string
  description: string
  to: string
  category: Exclude<ToolFilter, 'all'>
  keywords: string
  icon: typeof Layers
  featuredLabel?: string
}

const HUB_TOOLS: HubTool[] = [
  {
    id: 'all-converter',
    featuredLabel: 'Convert files',
    title: 'File Converter',
    description: `${CONVERSION_COUNT.toLocaleString('en-US')} conversions across images, documents, media, and data.`,
    to: '/converter/',
    category: 'image',
    keywords: 'all file converter convert anything png jpg pdf mp4',
    icon: Layers,
  },
  {
    id: 'pdf-converter',
    title: 'PDF Converter',
    description: 'Convert PDFs to PNG, JPG, text or Markdown.',
    to: '/format/pdf/',
    category: 'pdf',
    keywords: 'pdf document extract image png jpg txt md',
    icon: FileText,
  },
  {
    id: 'image-converter',
    title: 'Image Converter',
    description: 'Convert between WebP, AVIF, PNG, JPG, and more.',
    to: '/converter/images/',
    category: 'image',
    keywords: 'image compressor resize webp avif png jpg svg heic',
    icon: ImageIcon,
  },
  {
    id: 'video-converter',
    title: 'Video Converter',
    description: 'Convert MP4, MOV, WebM, MKV or export GIF.',
    to: '/converter/video/',
    category: 'video',
    keywords: 'video mp4 mov webm mkv gif clip',
    icon: Film,
  },
  {
    id: 'audio-converter',
    title: 'Audio Converter',
    description: 'Transcode MP3, WAV, FLAC, M4A, OGG & Opus.',
    to: '/converter/audio/',
    category: 'audio',
    keywords: 'audio mp3 wav flac m4a ogg opus sound',
    icon: Music,
  },
  {
    id: 'data-bridge',
    title: 'Data Converter',
    description: 'Convert JSON, CSV, YAML, TOML, SQL, and XML.',
    to: '/converter/data/',
    category: 'data',
    keywords: 'json yaml csv tsv toml ini sql xml env data developer',
    icon: FileCode2,
  },
  {
    id: 'doc-tools',
    title: 'Document Converter',
    description: 'Convert DOCX, RTF, Markdown & HTML to PDF.',
    to: '/converter/documents/',
    category: 'pdf',
    keywords: 'docx rtf markdown html txt pdf document',
    icon: FileText,
  },
  {
    id: 'dev-workbench',
    title: 'Color, Hash & Unit Tools',
    description: 'OKLCH swatches, SHA-256, JWT decode & timestamps.',
    to: '/converter/#tools',
    category: 'data',
    keywords: 'color palette oklch hex sha256 jwt base64 units time developer',
    icon: Palette,
  },
  {
    id: 'device-suite',
    featuredLabel: 'Test devices',
    title: 'Device Testing Suite',
    description: '10 browser diagnostics for input, AV, display, gamepad & touch.',
    to: '/devices/',
    category: 'hardware',
    keywords: 'device hardware tester keyboard mouse mic webcam screen gamepad touch',
    icon: Keyboard,
  },
  {
    id: 'keyboard-tester',
    title: 'Keyboard Tester',
    description: 'Check every key switch, modifier & N-key rollover.',
    to: '/devices/keyboard/',
    category: 'hardware',
    keywords: 'keyboard rollover nkro switches keys tester',
    icon: Keyboard,
  },
  {
    id: 'mouse-double-click',
    title: 'Mouse Double-Click & Polling',
    description: 'Detect switch chatter & measure up to 8000 Hz polling rate.',
    to: '/devices/mouse-double-click/',
    category: 'hardware',
    keywords: 'mouse double click chatter polling rate hz',
    icon: Keyboard,
  },
  {
    id: 'av-tester',
    title: 'Mic, Webcam & Headphones',
    description: 'Live mic waveform, camera feed & stereo L/R audio check.',
    to: '/devices/mic/',
    category: 'hardware',
    keywords: 'microphone webcam camera headphones left right stereo audio',
    icon: Mic,
  },
  {
    id: 'display-tester',
    title: 'Dead Pixel & Refresh Rate',
    description: 'Fullscreen pixel test, Hz estimator & multi-touch pad.',
    to: '/devices/dead-pixel/',
    category: 'hardware',
    keywords: 'dead pixel stuck refresh rate hz screen monitor touchscreen',
    icon: Monitor,
  },
  {
    id: 'gamepad-tester',
    title: 'Gamepad & Joystick Drift',
    description: 'Check analog stick drift, buttons, triggers & rumble.',
    to: '/devices/gamepad/',
    category: 'hardware',
    keywords: 'gamepad controller joystick drift xbox ps5 dualsense rumble',
    icon: Gamepad2,
  },
  {
    id: 'id-suite',
    featuredLabel: 'Prep ID photos',
    title: 'ID & Exam Prep Suite',
    description: 'Passport photo, signature resizer, KB compressor & print sheets.',
    to: '/id-tools/',
    category: 'id',
    keywords: 'passport photo signature upsc ssc visa print sheet kb compressor',
    icon: ScanFace,
  },
  {
    id: 'passport-photo-tool',
    title: 'Passport Photo & Print Sheet',
    description: '35x45 mm / 2x2 in cropper and 300 DPI 4x6 / A4 print sheets.',
    to: '/id-tools/passport-photo/',
    category: 'id',
    keywords: 'passport photo maker 35x45 2x2 print sheet 4x6 a4',
    icon: ScanFace,
  },
  {
    id: 'kb-compressor-tool',
    title: '20KB / 50KB / 100KB Compressor',
    description: 'Compress images & PDFs to exact portal KB upload limits.',
    to: '/id-tools/image-compressor/',
    category: 'id',
    keywords: '20kb 50kb 100kb image pdf compressor target size',
    icon: FileText,
  },
  {
    id: 'visa-validator-tool',
    title: 'Visa & Upload Validator',
    description: 'Check visa dimensions, signature size & portal upload rules.',
    to: '/id-tools/visa-checker/',
    category: 'id',
    keywords: 'visa dimension checker upload requirement validator upsc ssc',
    icon: ShieldCheck,
  },
  {
    id: 'privacy-suite',
    featuredLabel: 'Protect files',
    title: 'Privacy & Security Suite',
    description: 'EXIF remover, PDF redaction, face blur, AES-256 & PDF lock.',
    to: '/privacy-tools/',
    category: 'privacy',
    keywords: 'privacy security exif metadata redaction blur watermark encrypt checksum',
    icon: LockKeyhole,
  },
  {
    id: 'exif-tools',
    title: 'EXIF & PDF Metadata Remover',
    description: 'Inspect and scrub hidden camera, GPS & PDF author metadata.',
    to: '/privacy-tools/image-metadata-remover/',
    category: 'privacy',
    keywords: 'exif metadata viewer remover pdf author gps strip',
    icon: FileText,
  },
  {
    id: 'redact-blur',
    title: 'PDF Redact, Blur & Watermark',
    description: 'Black out PDFs, blur faces, censor screenshots & stamp docs.',
    to: '/privacy-tools/pdf-redaction/',
    category: 'privacy',
    keywords: 'pdf redaction face blur screenshot censor watermark',
    icon: ShieldCheck,
  },
  {
    id: 'crypto-vault',
    title: 'File Encrypt, Checksum & PDF Lock',
    description: 'AES-256-GCM encryption, SHA-256 verifier & PDF password lock.',
    to: '/privacy-tools/file-encryption/',
    category: 'privacy',
    keywords: 'file encrypt decrypt aes checksum sha256 pdf password lock',
    icon: LockKeyhole,
  },
]

const FILTERS: { id: ToolFilter; label: string }[] = [
  { id: 'all', label: 'All tools' },
  { id: 'pdf', label: 'PDF' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' },
  { id: 'data', label: 'Data' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'id', label: 'ID & Exam' },
  { id: 'privacy', label: 'Privacy' },
]

const FEATURED_TOOLS = HUB_TOOLS.filter((tool) => tool.featuredLabel)

const SUITE_COUNTS = ['6,224+ pairs', '10 diagnostics', '8 prep tools', '10 security tools']

type DemoState = {
  target: 'png' | 'webp'
  converting: boolean
  done: boolean
  kb: number
}

const DEMO_INITIAL: DemoState = { target: 'png', converting: false, done: false, kb: 840 }
const DEMO_POSTER: DemoState = { target: 'webp', converting: false, done: true, kb: 142 }

async function demoScript(a: Act<DemoState>) {
  await a.wait(650)
  await a.move('pick-webp')
  await a.click('pick-webp')
  a.put({ target: 'webp' })
  await a.wait(300)
  await a.move('run-convert')
  await a.click('run-convert')
  a.put({ converting: true })
  await a.wait(600)
  a.put({ converting: false, done: true, kb: 142 })
  await a.wait(2200)
  a.put({ done: false, target: 'png', kb: 840 })
  await a.wait(450)
}

function HubStage() {
  return (
    <div className="bwb-stage-frame overflow-hidden">
      <Stage<DemoState>
        width={720}
        height={370}
        compact={{ below: 520, width: 358, height: 340 }}
        theme="dark"
        initial={DEMO_INITIAL}
        poster={DEMO_POSTER}
        script={demoScript}
      >
        {(s, _rect, layout) => (
          <Window
            url="builtwhilebroke.tech/converter"
            className="bwb-stage-win"
            sidebarWidth={150}
            sidebar={
              layout === 'compact' ? undefined : (
                <div className="flex h-full flex-col gap-1.5 p-3 text-xs text-neutral-400">
                  <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Suites
                  </div>
                  <div className="rounded-md bg-neutral-800/80 px-2.5 py-1.5 font-medium text-neutral-100">
                    01 · Converter
                  </div>
                  <div className="px-2.5 py-1.5">02 · Devices</div>
                  <div className="px-2.5 py-1.5">03 · ID & Exam</div>
                  <div className="px-2.5 py-1.5">04 · Privacy</div>
                  <div className="mt-auto border-t border-neutral-800/80 pt-2.5 font-mono text-[10px] text-neutral-500">
                    Client-side WASM
                  </div>
                </div>
              )
            }
          >
            <div className="flex flex-col gap-4 p-5 text-neutral-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-tight text-neutral-100">
                  Conversion Queue
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      s.target === 'png'
                        ? 'border-neutral-600 bg-neutral-800 text-neutral-100'
                        : 'border-neutral-800 bg-neutral-900 text-neutral-400'
                    }`}
                  >
                    PNG
                  </span>
                  <span
                    data-target="pick-webp"
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      s.target === 'webp'
                        ? 'border-neutral-300 bg-neutral-100 text-neutral-950'
                        : 'border-neutral-800 bg-neutral-900 text-neutral-400'
                    }`}
                  >
                    WebP 85%
                  </span>
                  <span
                    data-target="run-convert"
                    className="rounded-md bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-950"
                  >
                    {s.converting ? 'Working' : s.done ? 'Saved' : 'Convert'}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-neutral-800/80 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950/90">
                <div className="grid grid-cols-[minmax(0,1fr)_82px_78px] items-center gap-3 px-3.5 py-3 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-neutral-100">
                      {s.done ? 'launch-hero.webp' : 'launch-hero.png'}
                    </div>
                    <div className="font-mono text-[10px] text-neutral-500">
                      {s.done ? '1920x1080 · -83%' : '1920x1080 · RGBA'}
                    </div>
                  </div>
                  <div className="text-right font-mono text-neutral-300">
                    <Roll>{String(s.kb)}</Roll> KB
                  </div>
                  <div className="flex justify-end">
                    <Badge tone={s.done ? 'success' : 'neutral'}>
                      {s.converting ? 'Encoding' : s.done ? 'Ready' : 'Queued'}
                    </Badge>
                  </div>
                </div>

                <Collapse open={s.done} reveal="drop">
                  <div className="grid grid-cols-[minmax(0,1fr)_82px_78px] items-center gap-3 bg-neutral-900/50 px-3.5 py-2.5 text-[11px] text-neutral-300">
                    <span>0 bytes uploaded · Canvas WebP</span>
                    <span className="text-right font-mono text-neutral-200">14 ms</span>
                    <span className="flex justify-end">
                      <Badge tone="neutral">Local</Badge>
                    </span>
                  </div>
                </Collapse>

                {[0, 1, 2].map((i) => (
                  <div key={i} className="grid grid-cols-[minmax(0,1fr)_82px_78px] items-center gap-3 px-3.5 py-3">
                    <div className="flex flex-col gap-1.5">
                      <Bar w={[130, 108, 146][i]} h={8} r={4} tone={2} />
                      <Bar w={80} h={6} r={3} tone={1} />
                    </div>
                    <div className="flex justify-end">
                      <Bar w={40} h={7} r={3.5} tone={1} />
                    </div>
                    <div className="flex justify-end">
                      <Bar w={48} h={16} r={8} tone={1} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Window>
        )}
      </Stage>
    </div>
  )
}

export function BwbHub() {
  const [filter, setFilter] = useState<ToolFilter>('all')
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase()
    return HUB_TOOLS.filter((tool) => {
      if (filter !== 'all' && tool.category !== filter) return false
      if (!q) return true
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q)
      )
    })
  }, [filter, query])

  return (
    <>
      <section className="bwb-hero-shell border-b border-neutral-800/70" aria-labelledby="hub-heading">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-converter-surface px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-300">
              <span>4 Suites</span>
              <span className="text-neutral-600">·</span>
              <span>Local-first</span>
            </div>
            <h1
              id="hub-heading"
              className="text-[clamp(2.5rem,5.2vw,4rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-neutral-100"
            >
              Your browser.
              <br />
              Your toolkit.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400 sm:text-base">
              Convert files, test hardware, prep ID photos, and protect sensitive documents. Zero uploads, zero signups.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/converter/"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-accent px-4 py-2.5 text-xs font-semibold text-brand-ink transition-[background-color,transform] duration-150 ease-out hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <span>Open File Converter</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
              <a
                href="#tool-directory"
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-800 bg-converter-surface px-4 py-2.5 text-xs font-medium text-neutral-200 transition-[border-color,background-color,transform] duration-150 ease-out hover:border-neutral-700 hover:bg-neutral-900 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                Browse all tools
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <HubStage />
          </div>
        </div>

        <nav className="mx-auto max-w-6xl px-5 pb-12 sm:px-8" aria-label="Featured suites">
          <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-800/70 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_TOOLS.map(({ id, to, icon: Icon, featuredLabel, description }, idx) => (
              <li key={id} className="bg-converter-ground">
                <Link
                  to={to}
                  className="bwb-card group flex h-full flex-col justify-between gap-6 p-5 transition-colors duration-150 ease-out hover:bg-converter-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-signal"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-neutral-500">0{idx + 1}</span>
                    <span className="rounded border border-neutral-800 bg-converter-surface px-2 py-0.5 font-mono text-[10px] text-neutral-400">
                      {SUITE_COUNTS[idx]}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-100">
                        <Icon className="size-4 text-neutral-400 transition-colors group-hover:text-neutral-100" strokeWidth={1.6} aria-hidden="true" />
                        {featuredLabel}
                      </span>
                      <ArrowUpRight
                        className="size-3.5 text-neutral-500 transition-[color,transform] duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-100"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-400">{description}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <section id="tool-directory" tabIndex={-1} className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-18" aria-labelledby="tools-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500">
              Directory
            </p>
            <h2 id="tools-heading" className="text-2xl font-semibold tracking-tight text-neutral-100 sm:text-3xl">
              Find a tool
            </h2>
          </div>
          <label className="flex w-full items-center gap-2.5 rounded-lg border border-neutral-800 bg-converter-surface px-3.5 py-2.5 text-neutral-400 transition-colors focus-within:border-neutral-600 sm:w-76">
            <Search className="size-4 shrink-0 text-neutral-500" aria-hidden="true" />
            <span className="sr-only">Search tools</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools or formats..."
              aria-keyshortcuts="Meta+K Control+K"
              className="w-full min-w-0 bg-transparent text-xs text-neutral-100 placeholder:text-neutral-500 focus-visible:outline-none"
            />
            <kbd className="hidden shrink-0 rounded border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400 sm:inline-block">
              ⌘K
            </kbd>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap gap-1.5" role="group" aria-label="Filter tools by category">
          {FILTERS.map((item) => {
            const active = filter === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={`bwb-pill rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                  active
                    ? 'bg-brand-accent font-semibold text-brand-ink'
                    : 'border border-neutral-800 bg-converter-surface text-neutral-400 hover:border-neutral-700 hover:text-neutral-100'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {visibleTools.length > 0 ? (
          <ul className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-800/70 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTools.map(({ id, icon: Icon, to, title, description }) => (
              <li key={id} className="bg-converter-ground">
                <Link
                  to={to}
                  className="bwb-card group flex h-full items-start gap-3.5 p-5 transition-colors duration-150 ease-out hover:bg-converter-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-signal"
                >
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-neutral-800 bg-converter-surface text-neutral-400 transition-colors duration-150 group-hover:border-neutral-700 group-hover:text-neutral-100">
                    <Icon className="size-4" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold tracking-tight text-neutral-100">{title}</h3>
                      <ArrowUpRight
                        className="size-3.5 shrink-0 text-neutral-500 transition-[color,transform] duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-100"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400">{description}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 rounded-2xl border border-neutral-800 bg-converter-surface p-10 text-center">
            <p role="status" className="text-sm text-neutral-400">No matching tools.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setFilter('all')
                searchRef.current?.focus()
              }}
              className="mt-3 rounded-md border border-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-700"
            >
              Reset filters
            </button>
          </div>
        )}

        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-neutral-800/70 bg-neutral-800/70 sm:grid-cols-3">
          {[
            { num: '01', title: 'Zero server roundtrips', body: 'Files, photos, and sensor streams stay inside browser memory.' },
            { num: '02', title: 'Browser-native engines', body: 'Powered by ImageMagick WASM, PDF.js, WebCodecs, and Web Crypto.' },
            { num: '03', title: 'No account, no bloat', body: 'Open any tool directly with zero paywalls or watermarks.' },
          ].map((pillar) => (
            <div key={pillar.num} className="bg-converter-ground p-5">
              <div className="font-mono text-[11px] text-neutral-500">{pillar.num}</div>
              <h3 className="mt-2 text-sm font-semibold text-neutral-100">{pillar.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-400">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
