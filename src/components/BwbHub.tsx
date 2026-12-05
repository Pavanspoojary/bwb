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

const SUITE_GROUPS: { id: string; index: string; label: string; to: string; categories: ToolFilter[] }[] = [
  { id: 'converter', index: '01', label: 'File & Format Converter', to: '/converter/', categories: ['pdf', 'image', 'video', 'audio', 'data'] },
  { id: 'devices', index: '02', label: 'Device Testing', to: '/devices/', categories: ['hardware'] },
  { id: 'id', index: '03', label: 'ID & Exam Prep', to: '/id-tools/', categories: ['id'] },
  { id: 'privacy', index: '04', label: 'Privacy & Security', to: '/privacy-tools/', categories: ['privacy'] },
]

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

  const showGrouped = filter === 'all' && query.trim() === ''

  const renderToolRow = ({ id, icon: Icon, to, title, description, category }: HubTool) => (
    <li key={id}>
      <Link
        to={to}
        className="group flex items-center justify-between gap-4 rounded-lg px-3 py-3.5 -mx-3 transition-colors duration-150 ease-out hover:bg-neutral-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <Icon className="size-4 shrink-0 text-neutral-500 transition-colors duration-150 group-hover:text-neutral-100" strokeWidth={1.65} aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
            <h3 className="shrink-0 text-sm font-medium tracking-[-0.015em] text-neutral-200 transition-colors group-hover:text-neutral-100">
              {title}
            </h3>
            <p className="truncate text-xs text-neutral-500 transition-colors group-hover:text-neutral-400">
              {description}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[11px] uppercase tracking-wider text-neutral-600 sm:inline">
            {category}
          </span>
          <ArrowUpRight
            className="size-3.5 text-neutral-600 transition-[color,transform] duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-100"
            aria-hidden="true"
          />
        </div>
      </Link>
    </li>
  )

  return (
    <section id="tool-directory" tabIndex={-1} className="mx-auto max-w-4xl px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14" aria-labelledby="hub-heading">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="hub-heading" className="text-2xl font-medium tracking-[-0.03em] text-neutral-100 sm:text-3xl">
            Local-first browser tools
          </h1>
          <p className="mt-1.5 text-sm text-neutral-400">
            {visibleTools.length} utilities · {CONVERSION_COUNT.toLocaleString('en-US')}+ conversions · Zero uploads.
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
          <kbd className="hidden shrink-0 text-[10px] text-neutral-500 sm:inline-block">
            ⌘K
          </kbd>
        </label>
      </div>

      <div className="mt-7 flex flex-wrap gap-1.5" role="group" aria-label="Filter tools by category">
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
        showGrouped ? (
          <div className="bwb-enter mt-10 space-y-10">
            {SUITE_GROUPS.map((group) => {
              const items = visibleTools.filter((t) => group.categories.includes(t.category))
              if (items.length === 0) return null
              return (
                <div key={group.id}>
                  <div className="mb-2 flex items-center justify-between border-b border-neutral-800/70 pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] font-medium text-neutral-500">{group.index}</span>
                      <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-300">
                        {group.label}
                      </h2>
                    </div>
                    <Link
                      to={group.to}
                      className="inline-flex items-center gap-1 text-xs text-neutral-500 transition-colors hover:text-neutral-100"
                    >
                      <span>Open suite</span>
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                  </div>
                  <ul className="divide-y divide-neutral-800/45">
                    {items.map(renderToolRow)}
                  </ul>
                </div>
              )
            })}
          </div>
        ) : (
          <ul key={filter} className="bwb-enter mt-8 divide-y divide-neutral-800/45 border-t border-neutral-800/70">
            {visibleTools.map(renderToolRow)}
          </ul>
        )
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

      <p className="mt-12 text-xs text-neutral-500">
        Press <kbd className="text-neutral-400">⌘K</kbd> to search or <kbd className="text-neutral-400">M</kbd> for radial menu. Everything runs locally.
      </p>
    </section>
  )
}
