import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Calculator,
  Camera,
  Clock,
  Database,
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
  Sparkles,
  Spline,
  Type,
  X,
} from 'lucide-react'
import { Link, navigate } from '../lib/seo/router'
import { clearRecentTools, getRecentTools, removeRecentTool, type RecentTool } from '../lib/recent-tools'
import { CONVERSION_COUNT, formatLabel } from '../lib/converters/file-formats'
import {
  DATA_TOOLS_SEO,
  DESIGN_TOOLS_SEO,
  DEVICE_TOOLS_SEO,
  DEV_TOOLS_SEO,
  FINANCE_TOOLS_SEO,
  ID_TOOLS_SEO,
  IMAGE_TOOLS_SEO,
  LIVE_FORMATS,
  MEDIA_TOOLS_SEO,
  PAIRS,
  PDF_TOOLS_SEO,
  POPULAR,
  PRIVACY_TOOLS_SEO,
  TEXT_TOOLS_SEO,
  dataToolPath,
  designToolPath,
  deviceToolPath,
  financeToolPath,
  formatPath,
  idToolPath,
  imageToolPath,
  mediaToolPath,
  pairPath,
  pdfToolPath,
  privacyToolPath,
  textToolPath,
  toolPath,
} from '../lib/seo/pages'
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
    id: 'password-generator',
    title: 'Password & Passphrase Generator',
    description: 'Cryptographic random passwords and diceware passphrases.',
    to: '/tools/password-generator/',
    category: 'privacy',
    keywords: 'password generator passphrase random entropy crypto',
    icon: Shield,
  },
  {
    id: 'word-counter',
    title: 'Word & Character Counter',
    description: 'Live word, character, sentence, and reading time count.',
    to: '/tools/word-counter/',
    category: 'data',
    keywords: 'word counter character count reading time essay text',
    icon: FileText,
  },
  {
    id: 'image-resizer',
    title: 'Image Resizer & Rotator',
    description: 'Resize dimensions with aspect lock, rotate, and export.',
    to: '/tools/image-resizer/',
    category: 'image',
    keywords: 'resize image crop rotate dimensions width height webp jpg png',
    icon: ImageIcon,
  },
  {
    id: 'screen-recorder',
    title: 'Screen & Mic Recorder',
    description: 'Record screen, window, or tab locally with zero watermarks.',
    to: '/tools/screen-recorder/',
    category: 'video',
    keywords: 'screen recorder video capture mic webm no watermark',
    icon: Film,
  },
  {
    id: 'invoice-generator',
    title: 'Invoice PDF Generator',
    description: 'Build itemized invoices and export clean vector PDFs.',
    to: '/tools/invoice-generator/',
    category: 'pdf',
    keywords: 'invoice generator pdf billing receipt freelance',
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
  {
    id: 'compress-pdf',
    title: 'Compress PDF',
    description: 'Shrink PDF file size locally with Low, Balanced, or High presets.',
    to: '/pdf-tools/compress-pdf/',
    category: 'pdf',
    keywords: 'compress pdf shrink reduce size optimize',
    icon: FileText,
  },
  {
    id: 'watermark-pdf',
    title: 'Watermark & Page Numbers PDF',
    description: 'Stamp text watermarks or page numbers onto every PDF page.',
    to: '/pdf-tools/watermark-pdf/',
    category: 'pdf',
    keywords: 'watermark pdf page numbers stamp footer header',
    icon: FileText,
  },
  {
    id: 'unlock-pdf',
    title: 'Unlock PDF',
    description: 'Remove a known open password from a protected PDF locally.',
    to: '/pdf-tools/unlock-pdf/',
    category: 'pdf',
    keywords: 'unlock pdf decrypt remove password',
    icon: LockKeyhole,
  },
  {
    id: 'pdf-images-bridge',
    title: 'PDF to JPG / Images to PDF',
    description: 'Export PDF pages to JPG/PNG ZIP or combine images into one PDF.',
    to: '/pdf-tools/pdf-to-jpg/',
    category: 'pdf',
    keywords: 'pdf to jpg png images to pdf',
    icon: FileText,
  },
  {
    id: 'image-toolkit',
    title: 'Image Toolkit (Compress, Crop, Mockup)',
    description: 'Batch compress images, crop aspect ratios, or frame screenshots.',
    to: '/image-tools/',
    category: 'image',
    keywords: 'compress image crop screenshot mockup frame circle webp',
    icon: ImageIcon,
  },
  {
    id: 'media-toolkit',
    title: 'Media Toolkit (Trim, GIF, Extract Audio)',
    description: 'Trim video/audio, convert clips to GIF, and extract MP3/WAV.',
    to: '/media-tools/',
    category: 'video',
    keywords: 'trim video cut mp4 gif extract audio trim audio fade',
    icon: Film,
  },
  {
    id: 'qr-scanner',
    title: 'QR & Barcode Scanner',
    description: 'Scan QR codes from uploaded images or live webcam locally.',
    to: '/tools/qr-scanner/',
    category: 'data',
    keywords: 'qr scanner barcode reader webcam decode',
    icon: ScanFace,
  },
  {
    id: 'json-to-types',
    title: 'JSON to TypeScript, Zod & SQL',
    description: 'Generate TypeScript interfaces, Zod schemas, or SQL tables from JSON.',
    to: '/tools/json-to-types/',
    category: 'data',
    keywords: 'json to typescript ts zod sql schema interface',
    icon: FileCode2,
  },
  {
    id: 'timestamp-cron',
    title: 'Unix Timestamp & Cron Explainer',
    description: 'Convert epoch timestamps to ISO/UTC/local and decode cron expressions.',
    to: '/tools/timestamp-cron/',
    category: 'data',
    keywords: 'unix timestamp epoch cron schedule converter',
    icon: FileCode2,
  },
  {
    id: 'markdown-editor',
    title: 'Markdown Live Editor',
    description: 'Write Markdown with split-pane live preview and HTML/.md export.',
    to: '/tools/markdown-editor/',
    category: 'data',
    keywords: 'markdown editor preview html export readme',
    icon: FileText,
  },
  {
    id: 'uuid-generator',
    title: 'UUID, ULID & NanoID Generator',
    description: 'Bulk generate UUID v4, ULID, and NanoID strings locally.',
    to: '/tools/uuid-generator/',
    category: 'data',
    keywords: 'uuid ulid nanoid guid generator crypto',
    icon: FileCode2,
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
    to: '/image-tools/',
    ctaLabel: 'Open Image Toolkit',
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
    to: '/media-tools/',
    ctaLabel: 'Open Media Toolkit',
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
  {
    id: 'finance',
    index: '09',
    label: 'Finance',
    suite: 'Calculators & Tax',
    description: 'Loan EMI, SIP & compound interest, GST/tax, and freelance hourly rates.',
    to: '/finance-tools/',
    ctaLabel: 'Open Finance Suite',
    icon: Calculator,
    tools: [
      { label: 'EMI & Loan', hint: 'Monthly', to: '/finance-tools/emi-calculator/' },
      { label: 'SIP & Returns', hint: 'Compound', to: '/finance-tools/sip-calculator/' },
      { label: 'GST & Tax', hint: 'Slabs', to: '/finance-tools/gst-calculator/' },
      { label: 'Freelance Rate', hint: 'Hourly', to: '/finance-tools/freelance-calculator/' },
    ],
  },
  {
    id: 'text',
    index: '10',
    label: 'Text',
    suite: 'Writing & Cleanup',
    description: 'Remove duplicates, convert case & URL slugs, Lorem Ipsum & find/replace.',
    to: '/text-tools/',
    ctaLabel: 'Open Text Tools',
    icon: Type,
    tools: [
      { label: 'Text Cleaner', hint: 'Dedupe / Sort', to: '/text-tools/text-cleaner/' },
      { label: 'Case & Slug', hint: 'kebab / camel', to: '/text-tools/case-converter/' },
      { label: 'Lorem Ipsum', hint: 'Placeholder', to: '/text-tools/lorem-generator/' },
      { label: 'Find & Replace', hint: 'Regex', to: '/text-tools/find-replace/' },
    ],
  },
  {
    id: 'design',
    index: '11',
    label: 'Design',
    suite: 'CSS & SVG',
    description: 'CSS gradients, glassmorphism, WCAG contrast, SVG waves & fluid clamp().',
    to: '/design-tools/',
    ctaLabel: 'Open Design Studio',
    icon: Sparkles,
    tools: [
      { label: 'CSS Gradients', hint: 'Linear / Conic', to: '/design-tools/css-gradient/' },
      { label: 'Glass & Shadow', hint: 'Blur CSS', to: '/design-tools/css-shadow-glass/' },
      { label: 'Contrast Check', hint: 'WCAG AA/AAA', to: '/design-tools/contrast-checker/' },
      { label: 'SVG Waves', hint: 'Export SVG', to: '/design-tools/svg-wave/' },
    ],
  },
  {
    id: 'data',
    index: '12',
    label: 'Data',
    suite: 'Tables & Charts',
    description: 'Filterable CSV/JSON table viewer, instant SVG chart maker & SQL formatter.',
    to: '/data-tools/',
    ctaLabel: 'Open Data Studio',
    icon: Database,
    tools: [
      { label: 'Table Viewer', hint: 'CSV / JSON', to: '/data-tools/table-viewer/' },
      { label: 'Chart Maker', hint: 'Bar / Line SVG', to: '/data-tools/chart-maker/' },
      { label: 'SQL Formatter', hint: 'Prettify', to: '/data-tools/sql-formatter/' },
      { label: 'Data Converter', hint: 'JSON / YAML', to: '/converter/data/' },
    ],
  },
]

const prefetched = new Set<string>()
function prefetchSuite(to: string) {
  if (prefetched.has(to)) return
  prefetched.add(to)
  if (to.startsWith('/devices')) void import('./DeviceSuite')
  else if (to.startsWith('/id-tools')) void import('./IdSuite')
  else if (to.startsWith('/privacy-tools')) void import('./PrivacySuite')
  else if (to.startsWith('/tools')) void import('./ToolsSuite')
  else if (to.startsWith('/pdf-tools')) void import('./PdfSuite')
  else if (to.startsWith('/image-tools')) void import('./ImageSuite')
  else if (to.startsWith('/media-tools')) void import('./MediaSuite')
  else if (to.startsWith('/finance-tools')) void import('./FinanceSuite')
  else if (to.startsWith('/text-tools')) void import('./TextSuite')
  else if (to.startsWith('/design-tools')) void import('./DesignSuite')
  else if (to.startsWith('/data-tools')) void import('./DataSuite')
  else if (to.startsWith('/converter') || to.startsWith('/convert') || to.startsWith('/format')) {
    void import('./FileConverter')
    void import('./SeoPageView')
  }
}

function Crosshair({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute z-20 text-neutral-600/80 ${className}`}>
      <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
        <path d="M5.5 0V11M0 5.5H11" stroke="currentColor" strokeWidth="1" />
      </svg>
    </span>
  )
}

function RailCrosshairs() {
  return (
    <>
      <Crosshair className="-left-[5.5px] -top-[5.5px]" />
      <Crosshair className="-right-[5.5px] -top-[5.5px]" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px left-1/2 h-px w-screen -translate-x-1/2 bg-neutral-800/70"
      />
    </>
  )
}

interface SearchEntry {
  id: string
  title: string
  category: string
  to: string
  keywords: string
}

function buildSearchIndex(): SearchEntry[] {
  const byPath = new Map<string, SearchEntry>()
  const add = (entry: SearchEntry) => {
    if (!byPath.has(entry.to)) byPath.set(entry.to, entry)
  }

  for (const t of HUB_TOOLS) {
    add({ id: t.id, title: t.title, category: t.category, to: t.to, keywords: `${t.description} ${t.keywords}` })
  }
  for (const t of PDF_TOOLS_SEO) add({ id: `pdf-${t.id}`, title: t.name, category: 'pdf', to: pdfToolPath(t.id), keywords: t.description })
  for (const t of IMAGE_TOOLS_SEO) add({ id: `img-${t.id}`, title: t.name, category: 'image', to: imageToolPath(t.id), keywords: t.description })
  for (const t of MEDIA_TOOLS_SEO) add({ id: `med-${t.id}`, title: t.name, category: 'media', to: mediaToolPath(t.id), keywords: t.description })
  for (const t of DEV_TOOLS_SEO) add({ id: `dev-${t.id}`, title: t.name, category: 'dev', to: toolPath(t.id), keywords: t.description })
  for (const t of ID_TOOLS_SEO) add({ id: `id-${t.id}`, title: t.name, category: 'id & exam', to: idToolPath(t.id), keywords: t.description })
  for (const t of PRIVACY_TOOLS_SEO) add({ id: `priv-${t.id}`, title: t.name, category: 'privacy', to: privacyToolPath(t.id), keywords: t.description })
  for (const t of DEVICE_TOOLS_SEO) add({ id: `hw-${t.id}`, title: t.name, category: 'device', to: deviceToolPath(t.id), keywords: t.description })
  for (const t of FINANCE_TOOLS_SEO) add({ id: `fin-${t.id}`, title: t.name, category: 'finance', to: financeToolPath(t.id), keywords: t.description })
  for (const t of TEXT_TOOLS_SEO) add({ id: `txt-${t.id}`, title: t.name, category: 'text', to: textToolPath(t.id), keywords: t.description })
  for (const t of DESIGN_TOOLS_SEO) add({ id: `des-${t.id}`, title: t.name, category: 'design', to: designToolPath(t.id), keywords: t.description })
  for (const t of DATA_TOOLS_SEO) add({ id: `dat-${t.id}`, title: t.name, category: 'data', to: dataToolPath(t.id), keywords: t.description })
  for (const [s, t] of POPULAR) {
    const label = `${formatLabel(s)} to ${formatLabel(t)}`
    add({ id: `pop-${s}-${t}`, title: label, category: 'convert', to: pairPath(s, t), keywords: `${s} ${t} convert ${s} to ${t}` })
  }
  for (const ext of LIVE_FORMATS) {
    const label = `${formatLabel(ext)} Converter`
    add({ id: `fmt-${ext}`, title: label, category: 'format', to: formatPath(ext), keywords: `${ext} format convert` })
  }
  return Array.from(byPath.values())
}

const ALL_SEARCH_ENTRIES = buildSearchIndex()

function scoreSearchEntry(entry: SearchEntry, q: string, tokens: string[]): number {
  const title = entry.title.toLowerCase()
  const kw = entry.keywords.toLowerCase()
  if (title === q) return 120
  if (title.startsWith(q)) return 95
  if (tokens.length > 1 && tokens.every((tok) => title.includes(tok))) return 85
  if (title.includes(q)) return 70
  if (tokens.every((tok) => title.includes(tok) || kw.includes(tok))) return 35
  return 0
}

export function BwbHub() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [recentHoverIndex, setRecentHoverIndex] = useState(0)
  const [recentTools, setRecentTools] = useState<RecentTool[]>(() => getRecentTools())
  const searchRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      setRecentTools(getRecentTools())
      setRecentHoverIndex(0)
    }
  }, [open])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        setOpen(true)
        return
      }
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (event.key === 'Escape') {
          setQuery('')
          setOpen(false)
          searchRef.current?.blur()
        }
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const tokens = q.split(/\s+/).filter(Boolean)
    const pairMatch = /^([a-z0-9]+)\s*(?:to|->|>|\s)\s*([a-z0-9]+)$/.exec(q)
    const directPairs: SearchEntry[] = []
    if (pairMatch) {
      const [, srcQ, dstQ] = pairMatch
      const normalize = (s: string) => (s === 'jpg' ? 'jpeg' : s)
      const sNorm = normalize(srcQ)
      const dNorm = normalize(dstQ)
      for (const p of PAIRS) {
        if ((p.source === sNorm || p.source.startsWith(srcQ)) && (p.target === dNorm || p.target.startsWith(dstQ))) {
          directPairs.push({
            id: `pair-${p.slug}`,
            title: `${formatLabel(p.source)} to ${formatLabel(p.target)}`,
            category: 'convert',
            to: pairPath(p.source, p.target),
            keywords: '',
          })
          if (directPairs.length >= 4) break
        }
      }
    }

    const scored = ALL_SEARCH_ENTRIES
      .map((entry) => ({ entry, score: scoreSearchEntry(entry, q, tokens) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.entry.title.length - b.entry.title.length)
      .map((x) => x.entry)

    const seen = new Set<string>()
    const merged: SearchEntry[] = []
    for (const item of [...directPairs, ...scored]) {
      if (seen.has(item.to)) continue
      seen.add(item.to)
      merged.push(item)
      if (merged.length >= 7) break
    }
    return merged
  }, [query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const showRecent = open && query.trim() === '' && recentTools.length > 0
  const showResults = open && query.trim() !== ''
  const showPopover = showRecent || showResults

  return (
    <section
      id="tool-directory"
      tabIndex={-1}
      aria-label="Toolkit directory"
      className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col px-4 sm:px-8"
    >
      <div className="relative flex flex-1 flex-col border-x border-neutral-800/70">
        {/* Top architectural dot-matrix rail */}
        <div className="relative">
          <RailCrosshairs />
          <div
            aria-hidden="true"
            style={{
              backgroundImage: 'radial-gradient(currentColor 0.85px, transparent 0.85px)',
              backgroundSize: '8px 8px',
            }}
            className="pointer-events-none absolute inset-0 text-neutral-500/20"
          />
          <div className="relative flex items-center justify-between px-4 py-2.5 text-[11px] tracking-[0.06em] text-neutral-400 sm:px-6">
            <span>Free tools. No subscriptions. Your files stay yours.</span>
            <span className="hidden uppercase tracking-[0.14em] text-neutral-500 sm:inline">Zero uploads</span>
          </div>
        </div>

        {/* Centered suite cards */}
        <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-4 sm:px-8 sm:py-6">
          <RailCrosshairs />
          <div className="bwb-enter mb-4 text-center sm:mb-6">
            <h1 className="text-[clamp(1.6rem,3.2vw,2.45rem)] font-medium leading-[1.08] tracking-[-0.035em] text-neutral-100">
              Your browser. Your toolkit.
            </h1>
            <p className="mt-1.5 text-xs text-neutral-400 sm:text-sm">
              Zero uploads, zero accounts — pick a suite below.
            </p>
          </div>

          <div className="grid w-full max-w-4xl grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {DIAL_SECTORS.map((sector, idx) => {
              const Icon = sector.icon
              return (
                <Link
                  key={sector.id}
                  to={sector.to}
                  onMouseEnter={() => prefetchSuite(sector.to)}
                  onFocus={() => prefetchSuite(sector.to)}
                  style={{ animationDelay: `${45 + idx * 22}ms` }}
                  className="bwb-card-enter group flex flex-col items-center justify-center rounded-xl border border-neutral-800/80 bg-converter-surface/45 px-3 py-3 text-center transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-neutral-600/80 hover:bg-converter-surface active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:px-4 sm:py-4"
                >
                  <Icon
                    className="size-4 text-neutral-400 transition-[color,transform] duration-150 group-hover:-translate-y-0.5 group-hover:text-brand-signal"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <div className="mt-2">
                    <div className="text-sm font-medium tracking-[-0.015em] text-neutral-100">
                      {sector.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-neutral-400">
                      {sector.suite}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Bottom architectural search rail */}
        <div className="relative px-4 py-4 sm:px-6">
          <RailCrosshairs />
          <Crosshair className="-bottom-[5.5px] -left-[5.5px]" />
          <Crosshair className="-bottom-[5.5px] -right-[5.5px]" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px left-1/2 h-px w-screen -translate-x-1/2 bg-neutral-800/70"
          />

          <div
            ref={boxRef}
            className={`relative mx-auto w-full transition-[max-width] duration-[360ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              open || query.trim() !== '' ? 'max-w-[440px]' : 'max-w-[300px] sm:max-w-[320px]'
            }`}
          >
            <label className="flex w-full items-center gap-3 rounded-full border border-white/[0.12] bg-neutral-900/45 px-4 py-3 text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-150 transition-[border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:border-white/25 focus-within:bg-neutral-900/55 focus-within:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_18px_44px_rgba(0,0,0,0.6)]">
              <Search className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
              <span className="sr-only">Search all tools</span>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setOpen(true)
                }}
                onKeyDown={(e) => {
                  if (!searchResults.length) return
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setActiveIndex((i) => (i + 1) % searchResults.length)
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setActiveIndex((i) => (i - 1 + searchResults.length) % searchResults.length)
                  } else if (e.key === 'Enter') {
                    e.preventDefault()
                    const target = searchResults[activeIndex] ?? searchResults[0]
                    if (target) {
                      setQuery('')
                      setOpen(false)
                      navigate(target.to)
                    }
                  }
                }}
                placeholder="Search tools & conversions..."
                aria-keyshortcuts="Meta+K Control+K"
                className="w-full min-w-0 bg-transparent text-sm text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('')
                    searchRef.current?.focus()
                  }}
                  className="rounded-full p-0.5 text-neutral-400 transition-colors hover:text-white"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span className="hidden shrink-0 items-center gap-1 sm:inline-flex" aria-hidden="true">
                  <kbd className="grid size-5 place-items-center rounded-md border border-white/10 bg-white/[0.06] font-mono text-[10px] text-neutral-300">⌘</kbd>
                  <kbd className="grid size-5 place-items-center rounded-md border border-white/10 bg-white/[0.06] font-mono text-[10px] text-neutral-300">K</kbd>
                </span>
              )}
            </label>

            <div
              aria-hidden={!showPopover}
              className={`absolute bottom-full left-0 right-0 z-20 mb-2.5 origin-bottom overflow-hidden rounded-[24px] border border-white/[0.11] bg-neutral-900/45 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl backdrop-saturate-150 transition-[opacity,transform,filter] duration-[320ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                showPopover
                  ? 'translate-y-0 scale-100 opacity-100 blur-0'
                  : 'pointer-events-none translate-y-2.5 scale-[0.96] opacity-0 blur-[3px]'
              }`}
            >
              {showRecent && (
                <div key="recent" className="bwb-faq-swap">
                  <div className="flex items-center justify-between px-3.5 py-1.5 text-xs text-neutral-400">
                    <span>Recent</span>
                    <button
                      type="button"
                      tabIndex={showPopover ? 0 : -1}
                      onClick={() => {
                        clearRecentTools()
                        setRecentTools([])
                      }}
                      className="transition-colors hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                  <ul className="relative mt-0.5">
                    <div
                      aria-hidden="true"
                      style={{ transform: `translateY(${Math.min(recentHoverIndex, Math.max(0, recentTools.length - 1)) * 40}px)` }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full border border-white/[0.06] bg-white/[0.07] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                    {recentTools.map((item, idx) => (
                      <li
                        key={item.path}
                        onMouseEnter={() => setRecentHoverIndex(idx)}
                        className="relative z-10 flex h-10 items-center justify-between gap-2 rounded-full px-3.5 text-sm"
                      >
                        <Link
                          to={item.path}
                          tabIndex={showPopover ? 0 : -1}
                          onFocus={() => setRecentHoverIndex(idx)}
                          onClick={() => setOpen(false)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-neutral-100"
                        >
                          <Clock className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                        <button
                          type="button"
                          tabIndex={showPopover ? 0 : -1}
                          aria-label={`Remove ${item.label} from recent`}
                          onClick={() => setRecentTools(removeRecentTool(item.path))}
                          className="rounded-full p-0.5 text-neutral-500 transition-colors hover:text-white"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {showResults && (
                <div key="results" className="bwb-faq-swap">
                  {searchResults.length > 0 ? (
                    <ul className="relative">
                      <div
                        aria-hidden="true"
                        style={{ transform: `translateY(${Math.min(activeIndex, searchResults.length - 1) * 40}px)` }}
                        className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full border border-white/[0.06] bg-white/[0.07] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                      {searchResults.map((tool, idx) => (
                        <li key={tool.to} className="relative z-10">
                          <Link
                            to={tool.to}
                            tabIndex={showPopover ? 0 : -1}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onFocus={() => setActiveIndex(idx)}
                            onClick={() => {
                              setQuery('')
                              setOpen(false)
                            }}
                            className={`flex h-10 items-center justify-between gap-3 rounded-full px-3.5 text-sm transition-colors duration-150 ${
                              idx === activeIndex ? 'text-white' : 'text-neutral-200'
                            }`}
                          >
                            <span className="truncate font-medium">{tool.title}</span>
                            <span className="shrink-0 text-xs text-neutral-400">{tool.category}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3.5 py-2.5 text-xs text-neutral-400">No matching tools or conversions.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="h-4 shrink-0 border-x border-neutral-800/70 sm:h-6" />
    </section>
  )
}
