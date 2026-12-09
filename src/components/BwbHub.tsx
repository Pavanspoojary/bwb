import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Camera,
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
  Shield,
  ShieldCheck,
  Spline,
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
    id: 'vectorizer',
    title: 'Image Vectorizer',
    description: 'Trace logos, sketches, and signatures to SVG, DXF, or vector PDF.',
    to: '/vectorizer/',
    category: 'image',
    keywords: 'trace vector logo sketch signature svg dxf laser cutting pdf png jpeg jpg batch',
    icon: Spline,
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
    title: 'Developer & Everyday Tools',
    description: 'JSON, QR code, diff checker, regex, SHA-256, OKLCH & favicon pack.',
    to: '/tools/',
    category: 'data',
    keywords: 'json yaml csv qr code diff checker regex sha256 jwt base64 color oklch favicon developer',
    icon: Palette,
  },
  {
    id: 'pdf-toolkit',
    title: 'PDF Toolkit',
    description: 'Merge, split, rotate, reorder, and sign PDFs locally.',
    to: '/pdf-tools/',
    category: 'pdf',
    keywords: 'pdf merge split extract rotate reorder delete pages sign signature',
    icon: FileText,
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

interface DialSector {
  id: string
  index: string
  label: string
  suite: string
  description: string
  to: string
  ctaLabel: string
  icon: typeof ArrowLeftRight
  tools: { label: string; hint: string; to: string }[]
}

const DIAL_SECTORS: DialSector[] = [
  {
    id: 'converter',
    index: '01',
    label: 'Converter',
    suite: 'All-type engine',
    description: `${CONVERSION_COUNT.toLocaleString('en-US')}+ local conversions across images, docs, media, and data.`,
    to: '/converter/',
    ctaLabel: 'Open Converter',
    icon: ArrowLeftRight,
    tools: [
      { label: 'PNG to JPG', hint: 'Image', to: '/convert/png-to-jpg/' },
      { label: 'WebP to PNG', hint: 'Image', to: '/convert/webp-to-png/' },
      { label: 'CSV to JSON', hint: 'Data', to: '/convert/csv-to-json/' },
      { label: 'Browse all formats', hint: 'Index', to: '/converter/' },
    ],
  },
  {
    id: 'pdf',
    index: '02',
    label: 'PDF',
    suite: 'Documents',
    description: 'Merge, split, rotate, sign, and convert PDFs to PNG, Markdown, or text.',
    to: '/pdf-tools/',
    ctaLabel: 'Open PDF Toolkit',
    icon: FileText,
    tools: [
      { label: 'Merge & Split PDF', hint: 'Lossless', to: '/pdf-tools/merge-pdf/' },
      { label: 'Sign & Organize PDF', hint: 'Pages', to: '/pdf-tools/sign-pdf/' },
      { label: 'PDF to PNG', hint: 'Extract', to: '/convert/pdf-to-png/' },
      { label: 'PDF Compressor', hint: 'Target KB', to: '/id-tools/pdf-compressor/' },
    ],
  },
  {
    id: 'images',
    index: '03',
    label: 'Images',
    suite: 'Raster & Vector',
    description: 'Batch-free browser image conversion for WebP, AVIF, PNG, JPG & SVG.',
    to: '/converter/images/',
    ctaLabel: 'Open Image Converter',
    icon: ImageIcon,
    tools: [
      { label: 'HEIC to JPG', hint: 'Mobile', to: '/convert/heic-to-jpg/' },
      { label: 'AVIF to PNG', hint: 'Web', to: '/convert/avif-to-png/' },
      { label: 'Image Vectorizer', hint: 'SVG / DXF / PDF', to: '/vectorizer/' },
      { label: 'SVG to PNG', hint: 'Vector', to: '/convert/svg-to-png/' },
      { label: 'Image Compressor', hint: '20–100KB', to: '/id-tools/image-compressor/' },
    ],
  },
  {
    id: 'media',
    index: '04',
    label: 'Media',
    suite: 'Video & Audio',
    description: 'Transcode MP4, MOV, WebM, GIF, MP3, WAV, FLAC & Opus in-browser.',
    to: '/converter/video/',
    ctaLabel: 'Open Media Tools',
    icon: Film,
    tools: [
      { label: 'MP4 to MP3', hint: 'Extract', to: '/convert/mp4-to-mp3/' },
      { label: 'MP4 to GIF', hint: 'Loop', to: '/convert/mp4-to-gif/' },
      { label: 'Video Converter', hint: 'MP4 / WebM', to: '/converter/video/' },
      { label: 'Audio Converter', hint: 'WAV / FLAC', to: '/converter/audio/' },
    ],
  },
  {
    id: 'devices',
    index: '05',
    label: 'Devices',
    suite: 'Hardware Diagnostics',
    description: '10 live browser tests for keyboard, mouse, mic, cam, screen & gamepad.',
    to: '/devices/',
    ctaLabel: 'Open Device Suite',
    icon: Monitor,
    tools: [
      { label: 'Keyboard & NKRO', hint: 'Switches', to: '/devices/keyboard/' },
      { label: 'Mouse & 8kHz Polling', hint: 'Chatter', to: '/devices/mouse-double-click/' },
      { label: 'Dead Pixel & Hz', hint: 'Display', to: '/devices/dead-pixel/' },
      { label: 'Gamepad Drift', hint: 'Joystick', to: '/devices/gamepad/' },
    ],
  },
  {
    id: 'id-tools',
    index: '06',
    label: 'ID & Exam',
    suite: 'Portal Prep',
    description: 'Crop 35x45 mm photos, whiten signatures, hit 20KB/50KB & print sheets.',
    to: '/id-tools/',
    ctaLabel: 'Open ID Prep',
    icon: Camera,
    tools: [
      { label: 'Passport Photo Maker', hint: '35x45 mm', to: '/id-tools/passport-photo/' },
      { label: 'Signature Resizer', hint: 'Clean bg', to: '/id-tools/signature-resizer/' },
      { label: '20KB / 50KB Compressor', hint: 'Exact KB', to: '/id-tools/image-compressor/' },
      { label: 'Visa & Upload Validator', hint: 'Check', to: '/id-tools/visa-checker/' },
    ],
  },
  {
    id: 'privacy',
    index: '07',
    label: 'Privacy',
    suite: 'Security & Redaction',
    description: 'Scrub EXIF, redact PDFs, blur faces, watermark & encrypt with AES-256.',
    to: '/privacy-tools/',
    ctaLabel: 'Open Privacy Suite',
    icon: Shield,
    tools: [
      { label: 'EXIF & Metadata Strip', hint: 'Images / PDF', to: '/privacy-tools/image-metadata-remover/' },
      { label: 'PDF Redaction', hint: 'Blackout', to: '/privacy-tools/pdf-redaction/' },
      { label: 'Face Blur & Censor', hint: 'On-device', to: '/privacy-tools/face-blur/' },
      { label: 'AES-256 File Encrypt', hint: 'Zero server', to: '/privacy-tools/file-encryption/' },
    ],
  },
  {
    id: 'workbench',
    index: '08',
    label: 'Dev Tools',
    suite: 'Developer Utilities',
    description: 'JSON/YAML formatter, QR generator, diff checker, regex, OKLCH & favicons.',
    to: '/tools/',
    ctaLabel: 'Open Dev Tools',
    icon: Palette,
    tools: [
      { label: 'QR Code Generator', hint: 'SVG / PNG', to: '/tools/qr-code-generator/' },
      { label: 'Diff & Regex Tools', hint: 'Compare', to: '/tools/diff-checker/' },
      { label: 'JSON & Color Tools', hint: 'OKLCH', to: '/tools/json-formatter/' },
      { label: 'Favicon Generator', hint: 'ICO / PWA', to: '/tools/favicon-generator/' },
    ],
  },
]

const DIAL_SIZE = 340
const DIAL_CENTER = DIAL_SIZE / 2
const DIAL_INNER_R = 58
const DIAL_OUTER_R = 170
const DIAL_ICON_R = 116
const DIAL_DOT_R = 45
const DIAL_STEP = 360 / DIAL_SECTORS.length

function dialPolar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function dialWedge(index: number): string {
  const startAngle = index * DIAL_STEP - DIAL_STEP / 2
  const endAngle = index * DIAL_STEP + DIAL_STEP / 2
  const p1 = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_OUTER_R, startAngle)
  const p2 = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_OUTER_R, endAngle)
  const p3 = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_INNER_R, endAngle)
  const p4 = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_INNER_R, startAngle)
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${DIAL_OUTER_R} ${DIAL_OUTER_R} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${DIAL_INNER_R} ${DIAL_INNER_R} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

const prefetched = new Set<string>()
function prefetchSuite(to: string) {
  if (prefetched.has(to)) return
  prefetched.add(to)
  if (to.startsWith('/devices')) void import('./DeviceSuite')
  else if (to.startsWith('/id-tools')) void import('./IdSuite')
  else if (to.startsWith('/privacy-tools')) void import('./PrivacySuite')
  else if (to.startsWith('/converter') || to.startsWith('/convert') || to.startsWith('/format')) {
    void import('./FileConverter')
    void import('./SeoPageView')
  }
}

export function BwbHub() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [query, setQuery] = useState('')
  const dialRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const wasActiveOnDownRef = useRef(true)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        return
      }
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (event.key === 'Escape') {
          setQuery('')
          searchRef.current?.blur()
        }
        return
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((prev) => (prev + 1) % DIAL_SECTORS.length)
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((prev) => (prev - 1 + DIAL_SECTORS.length) % DIAL_SECTORS.length)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return HUB_TOOLS.filter(
      (tool) =>
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q),
    ).slice(0, 6)
  }, [query])

  const sectorFromPoint = (clientX: number, clientY: number): number | null => {
    const rect = dialRef.current?.getBoundingClientRect()
    if (!rect) return null
    const dx = clientX - (rect.left + rect.width / 2)
    const dy = clientY - (rect.top + rect.height / 2)
    const dist = Math.hypot(dx, dy)
    if (dist < (rect.width * (DIAL_INNER_R / DIAL_SIZE)) * 0.85) return null
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    if (angle < 0) angle += 360
    return Math.round(angle / DIAL_STEP) % DIAL_SECTORS.length
  }

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const idx = sectorFromPoint(e.clientX, e.clientY)
    if (idx === null) {
      wasActiveOnDownRef.current = true
      return
    }
    wasActiveOnDownRef.current = idx === activeIndex
    if (idx !== activeIndex) {
      setActiveIndex(idx)
    }
  }

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && e.buttons === 0) return
    const idx = sectorFromPoint(e.clientX, e.clientY)
    if (idx !== null && idx !== activeIndex) {
      setActiveIndex(idx)
    }
  }

  const handleDialClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const idx = sectorFromPoint(e.clientX, e.clientY)
    if (idx === null) return
    if (!wasActiveOnDownRef.current || idx !== activeIndex) {
      e.preventDefault()
      setActiveIndex(idx)
    }
  }

  const active = DIAL_SECTORS[activeIndex]
  const dotAngle = activeIndex * DIAL_STEP
  const hubPct = `${((DIAL_INNER_R * 2) / DIAL_SIZE) * 100}%`

  useEffect(() => {
    prefetchSuite(active.to)
  }, [active.to])

  return (
    <section
      id="tool-directory"
      tabIndex={-1}
      aria-label="Interactive toolkit dial"
      className="mx-auto flex min-h-[calc(100dvh-4.5rem)] max-w-5xl flex-col items-center justify-center gap-6 px-4 py-4 sm:gap-8 sm:px-8 sm:py-6"
    >
      <div className="grid w-full items-center justify-items-center gap-6 sm:gap-10 lg:grid-cols-[auto_380px] lg:justify-center lg:gap-14">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(circle, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 42%, rgba(0,0,0,0.14) 64%, transparent 78%)',
            }}
            className="bwb-dial-shadow pointer-events-none absolute inset-0 translate-y-5 scale-[1.12] rounded-full blur-2xl"
          />
          <div
            ref={dialRef}
            onPointerDown={handleDialPointerDown}
            onPointerMove={handleDialPointerMove}
            onClick={handleDialClick}
            className="relative z-10 aspect-square w-[min(276px,calc(100vw-2rem))] touch-none select-none rounded-full bg-converter-surface sm:w-[340px]"
          >
          <svg
            viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = i * DIAL_STEP
              const p1 = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_OUTER_R - 7, angle)
              const p2 = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_OUTER_R - 2, angle)
              return (
                <line
                  key={i}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="currentColor"
                  strokeWidth={1}
                  className="text-neutral-700/70"
                />
              )
            })}

            {DIAL_SECTORS.map((sector, idx) => {
              const isActive = idx === activeIndex
              return (
                <path
                  key={sector.id}
                  d={dialWedge(idx)}
                  className={
                    isActive
                      ? 'fill-neutral-100/[0.055] transition-colors duration-150'
                      : 'fill-transparent transition-colors duration-150'
                  }
                />
              )
            })}
          </svg>

          {DIAL_SECTORS.map((sector, idx) => {
            const Icon = sector.icon
            const pos = dialPolar(DIAL_CENTER, DIAL_CENTER, DIAL_ICON_R, idx * DIAL_STEP)
            const isActive = idx === activeIndex
            return (
              <Link
                key={sector.id}
                to={sector.to}
                aria-label={`${sector.label} — ${sector.suite}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={(e) => {
                  if (!wasActiveOnDownRef.current || !isActive) {
                    e.preventDefault()
                    setActiveIndex(idx)
                  }
                }}
                style={{
                  left: `${(pos.x / DIAL_SIZE) * 100}%`,
                  top: `${(pos.y / DIAL_SIZE) * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute flex size-10 flex-col items-center justify-center rounded-full transition-[color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:size-12 ${
                  isActive ? 'scale-110 text-neutral-100' : 'text-neutral-500 hover:text-neutral-200'
                }`}
              >
                <Icon className="size-[17px] sm:size-[19px]" strokeWidth={1.65} aria-hidden="true" />
              </Link>
            )
          })}

          <Link
            to={active.to}
            aria-label={`Open ${active.label}`}
            style={{ width: hubPct, height: hubPct }}
            className="group absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-800 bg-converter-ground shadow-[0_12px_28px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            <div
              style={{ transform: `rotate(${dotAngle}deg)` }}
              className="pointer-events-none absolute inset-0 transition-transform duration-150 ease-out"
            >
              <span
                style={{ top: `${((DIAL_INNER_R - DIAL_DOT_R - 2.5) / (DIAL_INNER_R * 2)) * 100}%` }}
                className="absolute left-1/2 size-[5px] -translate-x-1/2 rounded-full bg-brand-accent"
              />
            </div>
            <div className="flex h-full w-full flex-col items-center justify-center px-2 text-center">
              <span className="text-[9.5px] font-medium tracking-[0.16em] text-neutral-500 sm:text-[10px]">
                {active.index}
              </span>
              <span className="mt-0.5 text-xs font-medium tracking-[-0.02em] text-neutral-100 sm:text-sm">
                {active.label}
              </span>
            </div>
          </Link>
          </div>
        </div>

        <div key={active.id} className="bwb-enter w-full max-w-md lg:max-w-none">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-neutral-500">
            <span>{active.suite}</span>
            <span>{active.index} / 08</span>
          </div>

          <h1 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-neutral-100">
            {active.label}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-neutral-400">
            {active.description}
          </p>

          <ul className="mt-5 divide-y divide-neutral-800/50 border-y border-neutral-800/60">
            {active.tools.map((tool) => (
              <li key={tool.to}>
                <Link
                  to={tool.to}
                  className="group flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  <span className="font-medium text-neutral-200 transition-colors group-hover:text-neutral-100">
                    {tool.label}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-neutral-500">
                    <span>{tool.hint}</span>
                    <ArrowUpRight
                      className="size-3.5 text-neutral-600 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-100"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center justify-between gap-3">
            <Link
              to={active.to}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2 text-xs font-medium text-brand-ink transition-[background-color,transform] duration-150 ease-out hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <span>{active.ctaLabel}</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
            <span className="text-xs text-neutral-500">Zero uploads · Local-first</span>
          </div>
        </div>
      </div>

      <div className="relative w-full max-w-md">
        <label className="flex w-full items-center gap-2.5 rounded-full border border-neutral-800/90 bg-converter-surface/65 px-4 py-2 text-neutral-400 transition-colors focus-within:border-neutral-600">
          <Search className="size-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
          <span className="sr-only">Search all tools</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${HUB_TOOLS.length} utilities...`}
            aria-keyshortcuts="Meta+K Control+K"
            className="w-full min-w-0 bg-transparent text-xs text-neutral-100 placeholder:text-neutral-500 focus-visible:outline-none"
          />
          <kbd className="hidden shrink-0 text-[10px] text-neutral-500 sm:inline-block">⌘K</kbd>
        </label>

        {query.trim() !== '' && (
          <div className="bwb-enter absolute bottom-full left-0 right-0 z-20 mb-2 overflow-hidden rounded-2xl border border-neutral-800 bg-converter-surface p-1.5 shadow-2xl">
            {searchResults.length > 0 ? (
              <ul className="divide-y divide-neutral-800/40">
                {searchResults.map((tool) => (
                  <li key={tool.id}>
                    <Link
                      to={tool.to}
                      onClick={() => setQuery('')}
                      className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs transition-colors hover:bg-neutral-900/70"
                    >
                      <span className="font-medium text-neutral-100">{tool.title}</span>
                      <span className="truncate text-neutral-500">{tool.category}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-2.5 text-xs text-neutral-400">No matching tools.</p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
