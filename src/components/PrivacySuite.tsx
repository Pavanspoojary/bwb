import { useEffect, useState } from 'react'
import {
  ChevronDown,
  Eraser,
  Eye,
  EyeOff,
  FileKey2,
  FileLock2,
  FileSearch,
  Fingerprint,
  LockKeyhole,
  ScanEye,
  ShieldAlert,
  Stamp,
} from 'lucide-react'
import { Link, navigate } from '../lib/seo/router'
import { privacyToolPath, type Page } from '../lib/seo/pages'
import {
  ChecksumVerifier,
  FileEncryptionTool,
  ImageMetadataRemover,
  ImageMetadataViewer,
} from './privacy-tools/CryptoMetaTools'
import {
  DocumentWatermarkTool,
  FaceBlurTool,
  PdfMetadataRemover,
  PdfPasswordProtector,
  PdfRedactionTool,
  ScreenshotCensorTool,
} from './privacy-tools/PdfVisualTools'

export type PrivacyToolId =
  | 'image-metadata-remover'
  | 'pdf-metadata-remover'
  | 'pdf-redaction'
  | 'face-blur'
  | 'screenshot-censor'
  | 'watermark'
  | 'file-encryption'
  | 'image-metadata-viewer'
  | 'checksum'
  | 'pdf-password'

interface PrivacyToolMeta {
  id: PrivacyToolId
  label: string
  short: string
  description: string
  icon: typeof Eraser
}

const TOOLS: PrivacyToolMeta[] = [
  {
    id: 'image-metadata-remover',
    label: 'Image metadata remover',
    short: 'Strip EXIF',
    description: 'Remove EXIF camera tags, GPS coordinates, and PNG text chunks locally.',
    icon: Eraser,
  },
  {
    id: 'pdf-metadata-remover',
    label: 'PDF metadata remover',
    short: 'PDF metadata',
    description: 'Strip /Author, /Creator, /Producer, and timestamps from PDFs.',
    icon: FileSearch,
  },
  {
    id: 'pdf-redaction',
    label: 'PDF redaction tool',
    short: 'PDF redact',
    description: 'Draw permanent black redaction boxes over sensitive PDF regions.',
    icon: ShieldAlert,
  },
  {
    id: 'face-blur',
    label: 'Face blurring tool',
    short: 'Face blur',
    description: 'Blur or pixelate faces automatically (when supported) or by dragging regions.',
    icon: ScanEye,
  },
  {
    id: 'screenshot-censor',
    label: 'Screenshot sensitive info censor',
    short: 'Censor shot',
    description: 'Pixelate, blur, or black out API keys, emails, and secrets in screenshots.',
    icon: EyeOff,
  },
  {
    id: 'watermark',
    label: 'Document watermarking tool',
    short: 'Watermark',
    description: 'Stamp diagonal text watermarks onto images and multi-page PDFs.',
    icon: Stamp,
  },
  {
    id: 'file-encryption',
    label: 'File encryption & decryption',
    short: 'Encrypt file',
    description: 'Encrypt or decrypt any file locally using AES-256-GCM and PBKDF2-SHA256.',
    icon: FileKey2,
  },
  {
    id: 'image-metadata-viewer',
    label: 'Image metadata viewer',
    short: 'View EXIF',
    description: 'Inspect embedded EXIF camera model, ISO, timestamps, GPS flags, and PNG chunks.',
    icon: Eye,
  },
  {
    id: 'checksum',
    label: 'Local file checksum verifier',
    short: 'Checksums',
    description: 'Compute SHA-256, SHA-384, SHA-512, and SHA-1 digests and verify hashes.',
    icon: Fingerprint,
  },
  {
    id: 'pdf-password',
    label: 'PDF password protection',
    short: 'Lock PDF',
    description: 'Encrypt PDFs with an open password using standard PDF 1.4 RC4-128.',
    icon: FileLock2,
  },
]

const VALID_IDS = new Set<PrivacyToolId>(TOOLS.map((t) => t.id))

export function PrivacySuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<PrivacyToolId>(() => {
    if (page?.privacyTool && VALID_IDS.has(page.privacyTool as PrivacyToolId)) {
      return page.privacyTool as PrivacyToolId
    }
    return 'image-metadata-remover'
  })

  useEffect(() => {
    if (page?.privacyTool && VALID_IDS.has(page.privacyTool as PrivacyToolId)) {
      setActiveTool(page.privacyTool as PrivacyToolId)
    }
  }, [page?.privacyTool])

  const selectTool = (id: PrivacyToolId) => {
    setActiveTool(id)
    navigate(privacyToolPath(id), { keepScroll: true })
  }

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="privacy-tools-heading">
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
          id="privacy-tools-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'Privacy & security suite'}
        </h1>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Privacy and security tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeTool
          return (
            <button
              key={tool.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => selectTool(tool.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                selected
                  ? 'bg-brand-accent text-brand-ink'
                  : 'border border-neutral-800/90 bg-neutral-900/40 text-neutral-400 hover:border-neutral-700 hover:text-neutral-100'
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{tool.short}</span>
            </button>
          )
        })}
      </div>

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'image-metadata-remover' && <ImageMetadataRemover />}
        {activeTool === 'pdf-metadata-remover' && <PdfMetadataRemover />}
        {activeTool === 'pdf-redaction' && <PdfRedactionTool />}
        {activeTool === 'face-blur' && <FaceBlurTool />}
        {activeTool === 'screenshot-censor' && <ScreenshotCensorTool />}
        {activeTool === 'watermark' && <DocumentWatermarkTool />}
        {activeTool === 'file-encryption' && <FileEncryptionTool />}
        {activeTool === 'image-metadata-viewer' && <ImageMetadataViewer />}
        {activeTool === 'checksum' && <ChecksumVerifier />}
        {activeTool === 'pdf-password' && <PdfPasswordProtector />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All encryption, redaction, and metadata scrubbing run 100% locally in your browser.</span>
      </p>

      {page && (page.faqs.length > 0 || page.intro.length > 0) && (
        <details className="group mt-8 border-t border-neutral-800/70 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:text-neutral-100">
            <span>Info</span>
            <ChevronDown className="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="pt-4">
            {page.intro.map((p) => (
              <p key={p} className="mb-4 max-w-prose text-sm leading-relaxed text-neutral-400">{p}</p>
            ))}
            {page.faqs.length > 0 && (
              <section aria-labelledby="privacy-faq-heading" className="border-t border-neutral-800 pt-5">
                <h2 id="privacy-faq-heading" className="text-base font-medium tracking-tight">Frequently asked questions</h2>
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
