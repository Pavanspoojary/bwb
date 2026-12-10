import { Suspense, lazy, useEffect, useState } from 'react'
import {
  Binary,
  Braces,
  ChevronDown,
  Clock,
  FileCode2,
  FileText,
  Fingerprint,
  GitCompare,
  ImagePlus,
  KeyRound,
  LockKeyhole,
  Palette,
  QrCode,
  Regex,
  Scale,
  Scaling,
  ScanLine,
  Text,
  Video,
} from 'lucide-react'
import { Link } from '../lib/seo/router'
import { toolPath, type Page } from '../lib/seo/pages'

const Workbench = lazy(() => import('./Workbench').then((m) => ({ default: m.Workbench })))
const QrCodeGenerator = lazy(() => import('./tools/DevMiniTools').then((m) => ({ default: m.QrCodeGenerator })))
const DiffChecker = lazy(() => import('./tools/DevMiniTools').then((m) => ({ default: m.DiffChecker })))
const RegexTester = lazy(() => import('./tools/DevMiniTools').then((m) => ({ default: m.RegexTester })))
const FaviconGenerator = lazy(() => import('./tools/DevMiniTools').then((m) => ({ default: m.FaviconGenerator })))
const PasswordGenerator = lazy(() => import('./tools/ProductivityTools').then((m) => ({ default: m.PasswordGenerator })))
const WordCounter = lazy(() => import('./tools/ProductivityTools').then((m) => ({ default: m.WordCounter })))
const ImageResizerTool = lazy(() => import('./tools/ProductivityTools').then((m) => ({ default: m.ImageResizerTool })))
const ScreenRecorderTool = lazy(() => import('./tools/CreatorTools').then((m) => ({ default: m.ScreenRecorderTool })))
const InvoiceGeneratorTool = lazy(() => import('./tools/CreatorTools').then((m) => ({ default: m.InvoiceGeneratorTool })))
const QrScannerTool = lazy(() => import('./tools/ExtraDevTools').then((m) => ({ default: m.QrScannerTool })))
const JsonToTypesTool = lazy(() => import('./tools/ExtraDevTools').then((m) => ({ default: m.JsonToTypesTool })))
const TimestampCronTool = lazy(() => import('./tools/ExtraDevTools').then((m) => ({ default: m.TimestampCronTool })))
const MarkdownEditorTool = lazy(() => import('./tools/ExtraDevTools').then((m) => ({ default: m.MarkdownEditorTool })))
const UuidGeneratorTool = lazy(() => import('./tools/ExtraDevTools').then((m) => ({ default: m.UuidGeneratorTool })))

export type DevToolId =
  | 'json-formatter'
  | 'hash-generator'
  | 'color-converter'
  | 'unit-converter'
  | 'qr-code-generator'
  | 'qr-scanner'
  | 'diff-checker'
  | 'regex-tester'
  | 'favicon-generator'
  | 'password-generator'
  | 'word-counter'
  | 'image-resizer'
  | 'screen-recorder'
  | 'invoice-generator'
  | 'json-to-types'
  | 'timestamp-cron'
  | 'markdown-editor'
  | 'uuid-generator'

const TOOLS: {
  id: DevToolId
  label: string
  short: string
  description: string
  icon: typeof FileCode2
}[] = [
  {
    id: 'json-formatter',
    label: 'JSON, YAML & Data Formatter',
    short: 'JSON / Data',
    description: 'Format, validate, and convert JSON, YAML, CSV, TSV, XML, and .ENV locally.',
    icon: FileCode2,
  },
  {
    id: 'qr-code-generator',
    label: 'QR Code Generator',
    short: 'QR Code',
    description: 'Create QR codes for URLs, Wi-Fi networks, and vCards with SVG & PNG export.',
    icon: QrCode,
  },
  {
    id: 'diff-checker',
    label: 'Text & Code Diff Checker',
    short: 'Diff Checker',
    description: 'Compare two text or JSON snippets line-by-line without sending data to a server.',
    icon: GitCompare,
  },
  {
    id: 'regex-tester',
    label: 'Regex Tester',
    short: 'Regex',
    description: 'Test JavaScript regular expressions with live match highlights and common presets.',
    icon: Regex,
  },
  {
    id: 'hash-generator',
    label: 'Hash, Base64 & JWT Decoder',
    short: 'Hash / JWT',
    description: 'Compute SHA-256/512 hashes, encode Base64/URL/Hex, and decode JWT payloads.',
    icon: Binary,
  },
  {
    id: 'color-converter',
    label: 'Color & Contrast Converter',
    short: 'Color / OKLCH',
    description: 'Convert HEX, RGB, HSL, and OKLCH colors and check WCAG contrast ratios.',
    icon: Palette,
  },
  {
    id: 'unit-converter',
    label: 'Unit & Timestamp Converter',
    short: 'Units / Time',
    description: 'Convert data sizes, lengths, temperatures, durations, and Unix timestamps.',
    icon: Scale,
  },
  {
    id: 'favicon-generator',
    label: 'Favicon & App Icon Generator',
    short: 'Favicon Pack',
    description: 'Generate favicon.ico, 16–512px PNGs, apple-touch-icon, and manifest in one ZIP.',
    icon: ImagePlus,
  },
  {
    id: 'password-generator',
    label: 'Password & Passphrase Generator',
    short: 'Password',
    description: 'Generate cryptographically random passwords and multi-word passphrases locally.',
    icon: KeyRound,
  },
  {
    id: 'word-counter',
    label: 'Word & Character Counter',
    short: 'Word Counter',
    description: 'Count words, characters, sentences, paragraphs, and reading time instantly.',
    icon: Text,
  },
  {
    id: 'image-resizer',
    label: 'Image Resize & Rotate',
    short: 'Resize Image',
    description: 'Resize dimensions with aspect-ratio lock, rotate 90°, and export WebP, JPG, or PNG.',
    icon: Scaling,
  },
  {
    id: 'screen-recorder',
    label: 'Screen & Mic Recorder',
    short: 'Screen Record',
    description: 'Record screen, window, or browser tab with optional microphone and zero watermarks.',
    icon: Video,
  },
  {
    id: 'invoice-generator',
    label: 'Invoice PDF Generator',
    short: 'Invoice PDF',
    description: 'Build itemized invoices with tax and currency and download a clean PDF locally.',
    icon: FileText,
  },
  {
    id: 'qr-scanner',
    label: 'QR & Barcode Scanner',
    short: 'QR Scanner',
    description: 'Scan QR codes and barcodes from an uploaded image or live webcam locally.',
    icon: ScanLine,
  },
  {
    id: 'json-to-types',
    label: 'JSON to TypeScript, Zod & SQL',
    short: 'JSON → TS',
    description: 'Generate TypeScript interfaces, Zod schemas, or SQL tables from sample JSON.',
    icon: Braces,
  },
  {
    id: 'timestamp-cron',
    label: 'Unix Timestamp & Cron Explainer',
    short: 'Epoch / Cron',
    description: 'Convert Unix timestamps to UTC/ISO/local dates and inspect 5-field cron schedules.',
    icon: Clock,
  },
  {
    id: 'markdown-editor',
    label: 'Markdown Live Editor',
    short: 'Markdown',
    description: 'Write Markdown with live preview and export clean HTML or .md files.',
    icon: FileText,
  },
  {
    id: 'uuid-generator',
    label: 'UUID, ULID & NanoID Generator',
    short: 'UUID / ULID',
    description: 'Generate bulk v4 UUIDs, sortable ULIDs, and NanoIDs using Web Crypto.',
    icon: Fingerprint,
  },
]

const VALID_IDS = new Set<DevToolId>(TOOLS.map((t) => t.id))

export function ToolsSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<DevToolId>(() => {
    if (page?.devTool && VALID_IDS.has(page.devTool as DevToolId)) {
      return page.devTool as DevToolId
    }
    return 'json-formatter'
  })

  useEffect(() => {
    if (page?.devTool && VALID_IDS.has(page.devTool as DevToolId)) {
      setActiveTool(page.devTool as DevToolId)
    }
  }, [page?.devTool])

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="tools-heading">
      {page && page.crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-neutral-400">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            {page.crumbs.map((crumb) => (
              <li key={crumb.href} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-neutral-600">/</span>
                <Link to={crumb.href} className="hover:text-white">{crumb.label}</Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mb-6 text-center">
        <h1
          id="tools-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'Developer & everyday tools'}
        </h1>
      </div>

      <nav className="flex flex-wrap justify-center gap-1.5" aria-label="Developer and everyday tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeTool
          return (
            <Link
              key={tool.id}
              to={toolPath(tool.id)}
              aria-current={selected ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                selected
                  ? 'bg-brand-accent text-brand-ink'
                  : 'border border-neutral-800/90 bg-neutral-900/40 text-neutral-400 hover:border-neutral-700 hover:text-neutral-100'
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{tool.short}</span>
            </Link>
          )
        })}
      </nav>

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        <Suspense fallback={<div className="h-44 animate-pulse rounded-xl bg-neutral-900/50" />}>
          {activeTool === 'json-formatter' && <Workbench initialTab="data" hideTabs />}
          {activeTool === 'hash-generator' && <Workbench initialTab="text" hideTabs />}
          {activeTool === 'color-converter' && <Workbench initialTab="color" hideTabs />}
          {activeTool === 'unit-converter' && <Workbench initialTab="units" hideTabs />}
          {activeTool === 'qr-code-generator' && <QrCodeGenerator />}
          {activeTool === 'diff-checker' && <DiffChecker />}
          {activeTool === 'regex-tester' && <RegexTester />}
          {activeTool === 'favicon-generator' && <FaviconGenerator />}
          {activeTool === 'password-generator' && <PasswordGenerator />}
          {activeTool === 'word-counter' && <WordCounter />}
          {activeTool === 'image-resizer' && <ImageResizerTool />}
          {activeTool === 'screen-recorder' && <ScreenRecorderTool />}
          {activeTool === 'invoice-generator' && <InvoiceGeneratorTool />}
          {activeTool === 'qr-scanner' && <QrScannerTool />}
          {activeTool === 'json-to-types' && <JsonToTypesTool />}
          {activeTool === 'timestamp-cron' && <TimestampCronTool />}
          {activeTool === 'markdown-editor' && <MarkdownEditorTool />}
          {activeTool === 'uuid-generator' && <UuidGeneratorTool />}
        </Suspense>
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>Everything runs locally in your browser. No text, keys, or images leave your device.</span>
      </p>

      {page && (page.faqs.length > 0 || page.intro.length > 0) && (
        <details open className="group mt-8 border-t border-neutral-800/70 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:text-neutral-100">
            <span>Info</span>
            <ChevronDown className="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="pt-4">
            {page.intro.map((p) => (
              <p key={p} className="mb-4 max-w-prose text-sm leading-relaxed text-neutral-400">{p}</p>
            ))}
            {page.faqs.length > 0 && (
              <section aria-labelledby="tools-faq-heading" className="border-t border-neutral-800 pt-5">
                <h2 id="tools-faq-heading" className="text-base font-medium tracking-tight">Frequently asked questions</h2>
                <div className="mt-3 divide-y divide-neutral-800 border-y border-neutral-800">
                  {page.faqs.map((faq) => (
                    <details key={faq.q} className="group/faq py-3">
                      <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-neutral-200">
                        {faq.q}
                        <ChevronDown className="size-4 shrink-0 text-neutral-500 transition-transform group-open/faq:rotate-180" aria-hidden="true" />
                      </summary>
                      <p className="mt-2 max-w-prose text-sm leading-relaxed text-neutral-400">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </div>
        </details>
      )}
    </section>
  )
}
