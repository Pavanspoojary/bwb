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

type HeroModeId = 'convert' | 'devices' | 'id' | 'privacy'

interface HeroMode {
  id: HeroModeId
  pill: string
  status: string
  prompt: string
  heading: string
  noteLead: string
  noteMuted: string
  ctaTo: string
  ctaLabel: string
  quickLinks: { label: string; to: string }[]
}

const HERO_MODES: HeroMode[] = [
  {
    id: 'convert',
    pill: 'Converting',
    status: `${CONVERSION_COUNT.toLocaleString('en-US')} conversions · WASM & WebCodecs`,
    prompt: 'Drop any image, PDF, video, audio, or data file.',
    heading: 'File converter',
    noteLead: 'Zero uploads.',
    noteMuted: 'Always.',
    ctaTo: '/converter/',
    ctaLabel: 'Open Converter',
    quickLinks: [
      { label: 'PNG → JPG', to: '/convert/png-to-jpg/' },
      { label: 'PDF → PNG', to: '/convert/pdf-to-png/' },
      { label: 'MP4 → MP3', to: '/convert/mp4-to-mp3/' },
      { label: 'CSV → JSON', to: '/convert/csv-to-json/' },
    ],
  },
  {
    id: 'devices',
    pill: 'Testing',
    status: '10 browser-native hardware diagnostics',
    prompt: 'Check keyboard rollover, mouse chatter, mic, cam, or drift.',
    heading: 'Device testing suite',
    noteLead: 'No drivers.',
    noteMuted: 'Just the browser.',
    ctaTo: '/devices/',
    ctaLabel: 'Open Device Suite',
    quickLinks: [
      { label: 'Keyboard', to: '/devices/keyboard/' },
      { label: 'Double-click', to: '/devices/mouse-double-click/' },
      { label: 'Dead pixel', to: '/devices/dead-pixel/' },
      { label: 'Gamepad drift', to: '/devices/gamepad/' },
    ],
  },
  {
    id: 'id',
    pill: 'ID & Exam',
    status: '8 portal-ready photo & KB tools',
    prompt: 'Crop 35x45 mm photos, whiten signatures, or hit 20KB/50KB.',
    heading: 'ID & exam prep',
    noteLead: 'Exact KB.',
    noteMuted: 'Portal-ready.',
    ctaTo: '/id-tools/',
    ctaLabel: 'Open ID Prep',
    quickLinks: [
      { label: 'Passport photo', to: '/id-tools/passport-photo/' },
      { label: 'Signature', to: '/id-tools/signature-resizer/' },
      { label: 'Image to 50KB', to: '/id-tools/image-compressor/' },
      { label: 'Print sheet', to: '/id-tools/print-sheet/' },
    ],
  },
  {
    id: 'privacy',
    pill: 'Privacy',
    status: '10 local-first security & redaction tools',
    prompt: 'Scrub EXIF, black out PDFs, blur faces, or encrypt with AES-256.',
    heading: 'Privacy & security',
    noteLead: 'AES-256-GCM.',
    noteMuted: 'In memory.',
    ctaTo: '/privacy-tools/',
    ctaLabel: 'Open Privacy Suite',
    quickLinks: [
      { label: 'Strip EXIF', to: '/privacy-tools/image-metadata-remover/' },
      { label: 'Redact PDF', to: '/privacy-tools/pdf-redaction/' },
      { label: 'Encrypt file', to: '/privacy-tools/file-encryption/' },
      { label: 'Checksum', to: '/privacy-tools/checksum/' },
    ],
  },
]

export function BwbHub() {
  const [heroMode, setHeroMode] = useState<HeroModeId>('convert')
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

  const activeMode = HERO_MODES.find((m) => m.id === heroMode) ?? HERO_MODES[0]

  return (
    <>
      <section className="bwb-hero-shell" aria-labelledby="hub-heading">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="order-2 space-y-5 lg:order-1 lg:col-span-3 lg:pt-16">
              <p className="text-sm leading-relaxed text-neutral-300">
                You drop a file, test a switch, or lock a PDF. Everything runs right inside your browser.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={activeMode.ctaTo}
                  className="inline-flex items-center rounded-full bg-brand-accent px-5 py-2.5 text-xs font-medium text-brand-ink transition-[background-color,transform] duration-150 ease-out hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  {activeMode.ctaLabel}
                </Link>
                <span className="text-xs text-neutral-500">Free to use.</span>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6">
              <h1
                id="hub-heading"
                className="text-[clamp(2.5rem,5.4vw,4rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-neutral-100"
              >
                A toolkit that
                <br />
                stays on your device.
              </h1>

              <div className="mt-7 flex flex-wrap items-center gap-2" role="tablist" aria-label="Product suites">
                {HERO_MODES.map((mode) => {
                  const selected = mode.id === heroMode
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setHeroMode(mode.id)}
                      className={`bwb-pill rounded-full px-4 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                        selected
                          ? 'bg-brand-accent text-brand-ink'
                          : 'border border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                      }`}
                    >
                      {mode.pill}
                    </button>
                  )
                })}
              </div>

              <div key={activeMode.id} className="bwb-enter mt-6 space-y-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400">
                  <span className="inline-flex items-center gap-1.5 text-neutral-200">
                    <span className="bwb-dot-breathe size-1.5 rounded-full bg-neutral-200" aria-hidden="true" />
                    BuiltWhileBroke
                  </span>
                  <span className="text-neutral-600">·</span>
                  <span>{activeMode.status}</span>
                </div>

                <p className="font-editorial text-base italic text-neutral-400">
                  {activeMode.prompt}
                </p>

                <div className="pt-2">
                  <h2 className="text-lg font-medium tracking-tight text-neutral-100">{activeMode.heading}</h2>
                  <div className="mt-2.5 flex flex-wrap gap-3">
                    {activeMode.quickLinks.map((q) => (
                      <Link
                        key={q.to}
                        to={q.to}
                        className="group inline-flex items-center gap-1.5 border-b border-neutral-700/80 pb-0.5 text-sm text-neutral-300 transition-colors duration-150 hover:border-neutral-300 hover:text-neutral-100"
                      >
                        <span>{q.label}</span>
                        <ArrowUpRight className="size-3.5 text-neutral-500 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-200" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="order-3 hidden lg:col-span-3 lg:flex lg:justify-end lg:pt-20">
              <p key={activeMode.id} className="bwb-enter font-editorial text-sm text-neutral-300">
                <span className="mr-1.5 text-neutral-500">•</span>
                {activeMode.noteLead}{' '}
                <span className="text-neutral-500">{activeMode.noteMuted}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="tool-directory" tabIndex={-1} className="mx-auto max-w-6xl border-t border-neutral-800/60 px-5 py-14 sm:px-8 sm:py-18" aria-labelledby="tools-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="tools-heading" className="text-xl font-medium tracking-tight text-neutral-100 sm:text-2xl">
              All tools
            </h2>
            <p className="mt-1 font-editorial text-sm text-neutral-400">
              {visibleTools.length} utilities across 4 local-first suites.
            </p>
          </div>
          <label className="flex w-full items-center gap-2.5 rounded-full border border-neutral-800 bg-converter-surface/70 px-4 py-2 text-neutral-400 transition-colors focus-within:border-neutral-600 sm:w-72">
            <Search className="size-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
            <span className="sr-only">Search tools</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a tool..."
              aria-keyshortcuts="Meta+K Control+K"
              className="w-full min-w-0 bg-transparent text-xs text-neutral-100 placeholder:text-neutral-500 focus-visible:outline-none"
            />
            <kbd className="hidden shrink-0 font-mono text-[10px] text-neutral-500 sm:inline-block">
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
                    ? 'bg-brand-accent text-brand-ink'
                    : 'border border-neutral-800/90 text-neutral-400 hover:border-neutral-700 hover:text-neutral-100'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {visibleTools.length > 0 ? (
          <ul key={filter} className="bwb-enter mt-8 grid grid-cols-1 gap-x-8 divide-y divide-neutral-800/60 border-t border-neutral-800/60 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTools.map(({ id, icon: Icon, to, title, description }) => (
              <li key={id} className="border-b border-neutral-800/60">
                <Link
                  to={to}
                  className="bwb-card group flex items-start gap-3.5 py-5 transition-colors duration-150 ease-out hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-neutral-800 text-neutral-400 transition-colors duration-150 group-hover:border-neutral-600 group-hover:text-neutral-100">
                    <Icon className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-medium tracking-tight text-neutral-200 transition-colors group-hover:text-neutral-100">
                        {title}
                      </h3>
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
          <div className="mt-8 border-t border-neutral-800/60 py-10 text-center">
            <p role="status" className="text-sm text-neutral-400">No matching tools.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setFilter('all')
                searchRef.current?.focus()
              }}
              className="mt-3 rounded-full border border-neutral-800 px-4 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-700"
            >
              Reset filters
            </button>
          </div>
        )}

        <p className="mt-12 font-editorial text-xs text-neutral-500">
          • Press <kbd className="font-mono text-neutral-400">⌘K</kbd> anywhere on this page to search. Everything runs locally.
        </p>
      </section>
    </>
  )
}
