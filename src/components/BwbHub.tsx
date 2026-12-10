import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Calculator,
  Camera,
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

function SuiteVisual({ id }: { id: string }) {
  switch (id) {
    case 'converter':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="18" y="24" width="48" height="62" rx="4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="94" y="24" width="48" height="62" rx="4" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.2" fill="currentColor" fillOpacity="0.06" />
          <path d="M70 48H90M85 43L90 48L85 53" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M90 62H70M75 57L70 62L75 67" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28 42H54M28 52H48M104 42H130M104 52H124" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )
    case 'pdf':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="44" y="16" width="60" height="74" rx="3" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
          <rect x="54" y="22" width="60" height="74" rx="3" stroke="currentColor" strokeOpacity="0.8" strokeWidth="1.2" fill="#0e0e0e" />
          <path d="M66 40H102M66 50H102M66 60H90" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M66 76C74 70 82 82 94 74" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'images':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="28" y="18" width="104" height="74" rx="3" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
          <path d="M40 78L66 50L84 68L100 54L122 78" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="54" cy="38" r="7" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.3" />
          <path d="M24 28V14H38M122 14H136V28M24 82V96H38M122 96H136V82" stroke="currentColor" strokeOpacity="0.75" strokeWidth="1.3" />
        </svg>
      )
    case 'media':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="22" y="22" width="116" height="66" rx="4" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
          {[36, 46, 56, 66, 76, 86, 96, 106, 116, 124].map((x, idx) => {
            const h = [14, 28, 40, 22, 46, 34, 18, 38, 24, 16][idx]
            return <rect key={x} x={x} y={55 - h / 2} width="3.5" height={h} rx="1.75" fill="currentColor" fillOpacity={idx === 4 ? 0.95 : 0.45} />
          })}
        </svg>
      )
    case 'devices':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          {[0, 1, 2, 3].map((c) =>
            [0, 1, 2].map((r) => (
              <rect
                key={`${c}-${r}`}
                x={30 + c * 26}
                y={22 + r * 24}
                width="20"
                height="18"
                rx="3"
                stroke="currentColor"
                strokeOpacity={c === 1 && r === 1 ? 0.95 : 0.35}
                fill="currentColor"
                fillOpacity={c === 1 && r === 1 ? 0.2 : 0.03}
                strokeWidth="1.2"
              />
            )),
          )}
        </svg>
      )
    case 'id-tools':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="52" y="16" width="56" height="78" rx="4" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
          <circle cx="80" cy="44" r="11" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.3" />
          <path d="M62 76C65 65 95 65 98 76" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M44 26H52M44 84H52M108 26H116M108 84H116" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.1" />
        </svg>
      )
    case 'privacy':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <path d="M80 16L116 30V56C116 76 100 90 80 96C60 90 44 76 44 56V30L80 16Z" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.3" fill="currentColor" fillOpacity="0.05" />
          <rect x="66" y="48" width="28" height="20" rx="3" stroke="currentColor" strokeOpacity="0.9" strokeWidth="1.3" />
          <path d="M72 48V42C72 37.6 75.6 34 80 34C84.4 34 88 37.6 88 42V48" stroke="currentColor" strokeOpacity="0.9" strokeWidth="1.3" />
        </svg>
      )
    case 'workbench':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="24" y="20" width="112" height="70" rx="4" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
          <path d="M56 44L42 55L56 66M104 44L118 55L104 66M86 38L74 72" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'finance':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <path d="M24 84H136" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2" />
          <path d="M28 78C56 76 74 62 96 42C110 30 122 24 134 22" stroke="currentColor" strokeOpacity="0.9" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="96" cy="42" r="3.5" fill="currentColor" />
          <circle cx="134" cy="22" r="3.5" fill="currentColor" />
        </svg>
      )
    case 'text':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <path d="M36 74L52 32L68 74M41 62H63" stroke="currentColor" strokeOpacity="0.9" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 40H126M84 54H120M84 68H110" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'design':
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <circle cx="66" cy="55" r="24" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.3" />
          <circle cx="94" cy="55" r="24" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.3" fill="currentColor" fillOpacity="0.06" />
          <rect x="64" y="29" width="4" height="4" fill="currentColor" />
          <rect x="92" y="77" width="4" height="4" fill="currentColor" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-full w-full text-neutral-400" aria-hidden="true">
          <rect x="28" y="64" width="16" height="24" rx="2" fill="currentColor" fillOpacity="0.3" />
          <rect x="54" y="46" width="16" height="42" rx="2" fill="currentColor" fillOpacity="0.5" />
          <rect x="80" y="30" width="16" height="58" rx="2" fill="currentColor" fillOpacity="0.85" />
          <rect x="106" y="42" width="16" height="46" rx="2" fill="currentColor" fillOpacity="0.6" />
        </svg>
      )
  }
}

export function BwbHub() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const setRef = useRef<HTMLDivElement>(null)
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([])
  const innerRefs = useRef<(HTMLDivElement | null)[]>([])

  const repeatedSectors = useMemo(
    () => [0, 1, 2].flatMap((copy) => DIAL_SECTORS.map((sector, idx) => ({ sector, idx, copy }))),
    [],
  )

  useEffect(() => {
    const scroller = scrollRef.current
    const firstSet = setRef.current
    if (!scroller || !firstSet) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const centerInit = () => {
      const h = firstSet.offsetHeight
      if (h > 0 && scroller.scrollTop === 0) {
        scroller.scrollTop = h
      }
    }
    centerInit()

    let raf = 0
    const update = () => {
      raf = 0
      const setH = firstSet.offsetHeight
      if (setH > 0) {
        if (scroller.scrollTop < setH * 0.45) {
          scroller.scrollTop += setH
        } else if (scroller.scrollTop > setH * 1.55) {
          scroller.scrollTop -= setH
        }
      }

      const cRect = scroller.getBoundingClientRect()
      const viewCenter = cRect.top + cRect.height / 2
      const halfH = Math.max(1, cRect.height / 2)

      for (let i = 0; i < repeatedSectors.length; i++) {
        const wrap = wrapRefs.current[i]
        const inner = innerRefs.current[i]
        if (!wrap || !inner) continue
        if (reducedMotion) {
          wrap.style.transform = ''
          wrap.style.filter = ''
          inner.style.transform = ''
          continue
        }
        const rect = wrap.parentElement?.getBoundingClientRect() ?? wrap.getBoundingClientRect()
        if (rect.bottom < cRect.top - 200 || rect.top > cRect.bottom + 200) continue

        const cardCenter = rect.top + rect.height / 2
        const dir = cardCenter < viewCenter ? -1 : 1
        const dist = Math.abs(cardCenter - viewCenter) / halfH
        const rawT = Math.min(1, Math.max(0, (dist - 0.44) / 0.62))
        const t = rawT * rawT * (3 - 2 * rawT)
        const side = i % 2 === 0 ? -1 : 1

        if (t <= 0.001) {
          wrap.style.transform = 'translate(0%, 0%) translate3d(0px, 0px, 0px) rotate(0deg) rotateX(0deg) skew(0deg, 0deg)'
          wrap.style.filter = 'none'
          inner.style.transform = 'scale(1, 1)'
        } else {
          wrap.style.transform = `translate(${(side * 20 * t).toFixed(3)}%, 0%) translate3d(0px, 0px, ${(260 * t).toFixed(2)}px) rotate(${(side * dir * -1.2 * t).toFixed(3)}deg) rotateX(${(dir * 46 * t).toFixed(3)}deg) skew(${(side * dir * 9 * t).toFixed(3)}deg, 0deg)`
          wrap.style.filter = `blur(${(3.5 * t).toFixed(2)}px) brightness(${(100 - 78 * t).toFixed(2)}%) contrast(${(100 + 260 * t).toFixed(2)}%)`
          inner.style.transform = `scale(1, ${(1 + 0.65 * t).toFixed(3)})`
        }
      }
    }

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update)
    }

    update()
    scroller.addEventListener('scroll', schedule, { passive: true })
    const ro = new ResizeObserver(() => {
      centerInit()
      schedule()
    })
    ro.observe(scroller)
    ro.observe(firstSet)
    return () => {
      scroller.removeEventListener('scroll', schedule)
      ro.disconnect()
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [repeatedSectors.length])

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

  return (
    <section
      id="tool-directory"
      tabIndex={-1}
      aria-label="Toolkit directory"
      className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col px-4 sm:px-8"
    >
      <div className="relative flex min-h-0 flex-1 flex-col border-x border-neutral-800/70">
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

        {/* Infinite 3D reveal suite cards inside the 4-sided architectural frame */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <RailCrosshairs />
          <h1 className="sr-only">Your browser. Your toolkit.</h1>
          <div
            ref={scrollRef}
            style={{
              scrollbarWidth: 'none',
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)',
            }}
            className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-8 [&::-webkit-scrollbar]:hidden"
          >
            {[0, 1, 2].map((copy) => (
              <div
                key={copy}
                ref={copy === 0 ? setRef : undefined}
                aria-hidden={copy !== 1 ? true : undefined}
                className="mx-auto grid w-full max-w-sm grid-cols-2 gap-6 pb-6 sm:max-w-md sm:gap-8 sm:pb-8"
              >
                {DIAL_SECTORS.map((sector, idx) => {
                  const Icon = sector.icon
                  const flatIdx = copy * DIAL_SECTORS.length + idx
                  return (
                    <div key={`${copy}-${sector.id}`} style={{ perspective: '800px' }} className="relative">
                      <div
                        ref={(el) => { wrapRefs.current[flatIdx] = el }}
                        className="will-change-[transform,filter]"
                      >
                        <Link
                          to={sector.to}
                          tabIndex={copy === 1 ? undefined : -1}
                          onMouseEnter={() => prefetchSuite(sector.to)}
                          onFocus={() => prefetchSuite(sector.to)}
                          className="group block overflow-hidden rounded border border-neutral-800/80 bg-converter-surface/75 transition-[border-color,background-color] duration-150 hover:border-neutral-600/90 hover:bg-converter-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                        >
                          <div
                            ref={(el) => { innerRefs.current[flatIdx] = el }}
                            className="flex aspect-[1/1.2] flex-col justify-between p-3.5 text-left will-change-transform sm:p-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] tracking-[0.16em] text-neutral-500">{sector.index}</span>
                              <Icon className="size-3.5 text-neutral-500 transition-colors group-hover:text-brand-signal" strokeWidth={1.65} aria-hidden="true" />
                            </div>

                            <div className="my-auto flex h-24 items-center justify-center rounded border border-neutral-800/60 bg-neutral-950/60 p-2 transition-colors group-hover:border-neutral-700/80 sm:h-28">
                              <SuiteVisual id={sector.id} />
                            </div>

                            <div>
                              <div className="text-sm font-medium tracking-[-0.015em] text-neutral-100 sm:text-base">
                                {sector.label}
                              </div>
                              <div className="mt-0.5 text-[11px] font-medium text-neutral-400">
                                {sector.suite}
                              </div>
                            </div>
                          </div>
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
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

          <div ref={boxRef} className="relative mx-auto w-full max-w-md">
            <label className="flex w-full items-center gap-2.5 rounded-full border border-neutral-600/75 bg-neutral-900/95 px-4 py-2.5 text-neutral-300 backdrop-blur-md transition-colors focus-within:border-neutral-400 focus-within:bg-neutral-900">
              <Search className="size-4 shrink-0 text-neutral-300" aria-hidden="true" />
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
                placeholder="Search tools, PDFs, or conversions (e.g. jpg to png)..."
                aria-keyshortcuts="Meta+K Control+K"
                className="w-full min-w-0 bg-transparent text-xs text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('')
                    searchRef.current?.focus()
                  }}
                  className="rounded-full p-0.5 text-neutral-400 hover:text-white"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden shrink-0 rounded border border-neutral-700 bg-neutral-950/70 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300 sm:inline-block">⌘K</kbd>
              )}
            </label>

            {open && query.trim() !== '' && (
              <div className="bwb-enter absolute bottom-full left-0 right-0 z-20 mb-2 overflow-hidden rounded-2xl border border-neutral-800 bg-converter-surface p-1.5 shadow-2xl">
                {searchResults.length > 0 ? (
                  <ul className="divide-y divide-neutral-800/40">
                    {searchResults.map((tool, idx) => (
                      <li key={tool.to}>
                        <Link
                          to={tool.to}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            setQuery('')
                            setOpen(false)
                          }}
                          className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs transition-colors ${
                            idx === activeIndex ? 'bg-neutral-900 text-white' : 'text-neutral-200 hover:bg-neutral-900/70'
                          }`}
                        >
                          <span className="truncate font-medium">{tool.title}</span>
                          <span className="shrink-0 text-[11px] text-neutral-500">{tool.category}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-2.5 text-xs text-neutral-400">No matching tools or conversions.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="h-4 shrink-0 border-x border-neutral-800/70 sm:h-6" />
    </section>
  )
}
