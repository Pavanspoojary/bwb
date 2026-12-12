import { ScanLine as ScanCleanupIcon } from 'lucide-react'
import { ScanCleanup } from './utilities/Pictures'
import { useEffect, useState } from 'react'
import { ChevronDown, Combine, Crop, FileImage, FileOutput, FileStack, Hash, Layers, LockKeyhole, Minimize2, PenLine, Scissors, Stamp, Unlock } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { pdfToolPath, type Page } from '../lib/seo/pages'
import { FaqPillCloud } from './FaqPillCloud'
import { SuiteToolNav } from './SuiteToolNav'
import {
  CompressPdfTool,
  CropPdfTool,
  FlattenPdfTool,
  ImagesToPdfTool,
  MergePdfTool,
  OrganizePdfTool,
  PageNumbersPdfTool,
  PdfToImagesTool,
  SignPdfTool,
  SplitPdfTool,
  UnlockPdfTool,
  WatermarkPdfTool,
} from './pdf-tools/PdfToolkit'

export type PdfToolId = 'scan-cleanup'
  | 'merge-pdf'
  | 'split-pdf'
  | 'compress-pdf'
  | 'organize-pdf'
  | 'sign-pdf'
  | 'watermark-pdf'
  | 'page-numbers'
  | 'unlock-pdf'
  | 'pdf-to-jpg'
  | 'jpg-to-pdf'
  | 'crop-pdf'
  | 'flatten-pdf'

const TOOLS: {
  id: PdfToolId
  label: string
  short: string
  description: string
  icon: typeof Combine
}[] = [
  {
    id: 'merge-pdf',
    label: 'Merge PDFs',
    short: 'Merge PDF',
    description: 'Combine multiple PDF documents in any order without uploading them.',
    icon: Combine,
  },
  {
    id: 'split-pdf',
    label: 'Split & Extract PDF Pages',
    short: 'Split PDF',
    description: 'Extract a page range into one PDF or split every page into a ZIP archive.',
    icon: Scissors,
  },
  {
    id: 'organize-pdf',
    label: 'Rotate, Reorder & Delete PDF Pages',
    short: 'Organize PDF',
    description: 'Rotate individual pages 90 degrees, rearrange order, or remove unwanted pages.',
    icon: FileStack,
  },
  {
    id: 'sign-pdf',
    label: 'Sign PDF',
    short: 'Sign PDF',
    description: 'Draw a signature and stamp it onto any PDF page locally in your browser.',
    icon: PenLine,
  },
  {
    id: 'compress-pdf',
    label: 'Compress PDF',
    short: 'Compress',
    description: 'Shrink PDF file size locally with Low, Balanced, or High quality presets.',
    icon: Minimize2,
  },
  {
    id: 'watermark-pdf',
    label: 'Watermark PDF',
    short: 'Watermark',
    description: 'Stamp custom diagonal or horizontal text watermarks across every PDF page.',
    icon: Stamp,
  },
  {
    id: 'page-numbers',
    label: 'Add Page Numbers',
    short: 'Page Numbers',
    description: 'Insert formatted page numbers (1 / N, Page 1 of N) on every page.',
    icon: Hash,
  },
  {
    id: 'unlock-pdf',
    label: 'Unlock PDF',
    short: 'Unlock',
    description: 'Remove a known open password from a protected PDF locally in your browser.',
    icon: Unlock,
  },
  {
    id: 'pdf-to-jpg',
    label: 'PDF to JPG / PNG',
    short: 'PDF to Images',
    description: 'Export every PDF page as crisp JPG or PNG images in a single ZIP.',
    icon: FileOutput,
  },
  {
    id: 'jpg-to-pdf',
    label: 'JPG / PNG to PDF',
    short: 'Images to PDF',
    description: 'Combine multiple JPG, PNG, or WebP images into a single ordered PDF.',
    icon: FileImage,
  },
  {
    id: 'crop-pdf',
    label: 'Crop & Trim PDF Margins',
    short: 'Crop PDF',
    description: 'Trim extra margins or crop PDF pages to 4x6 shipping labels without rasterizing.',
    icon: Crop,
  },
  {
    id: 'flatten-pdf',
    label: 'Flatten Fillable PDF Forms',
    short: 'Flatten PDF',
    description: 'Lock interactive form fields, annotations, and pasted signatures permanently.',
    icon: Layers,
  },
  {
    id: 'scan-cleanup',
    label: 'Document scan cleanup',
    short: 'Document scan cleanup',
    description: 'Straighten a photo of a document, reduce shadows and preview the page before saving it as a single PDF in your browser.',
    icon: ScanCleanupIcon,
  },
]

const VALID_IDS = new Set<PdfToolId>(TOOLS.map((t) => t.id))

export function PdfSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<PdfToolId>(() => {
    if (page?.pdfTool && VALID_IDS.has(page.pdfTool as PdfToolId)) {
      return page.pdfTool as PdfToolId
    }
    return 'merge-pdf'
  })

  useEffect(() => {
    if (page?.pdfTool && VALID_IDS.has(page.pdfTool as PdfToolId)) {
      setActiveTool(page.pdfTool as PdfToolId)
    }
  }, [page?.pdfTool])

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="pdf-tools-heading">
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
          id="pdf-tools-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'PDF toolkit'}
        </h1>
      </div>

      <SuiteToolNav
        label="PDF tools"
        tools={TOOLS}
        activeId={activeTool}
        getHref={pdfToolPath}
      />

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'scan-cleanup' && <ScanCleanup />}
        {activeTool === 'merge-pdf' && <MergePdfTool />}
        {activeTool === 'split-pdf' && <SplitPdfTool />}
        {activeTool === 'compress-pdf' && <CompressPdfTool defaultTargetKb={page?.preset?.targetKb} />}
        {activeTool === 'organize-pdf' && <OrganizePdfTool />}
        {activeTool === 'sign-pdf' && <SignPdfTool />}
        {activeTool === 'watermark-pdf' && <WatermarkPdfTool />}
        {activeTool === 'page-numbers' && <PageNumbersPdfTool />}
        {activeTool === 'unlock-pdf' && <UnlockPdfTool />}
        {activeTool === 'pdf-to-jpg' && <PdfToImagesTool />}
        {activeTool === 'jpg-to-pdf' && <ImagesToPdfTool />}
        {activeTool === 'crop-pdf' && <CropPdfTool />}
        {activeTool === 'flatten-pdf' && <FlattenPdfTool />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All PDF pages are processed locally in your browser with zero uploads.</span>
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
              <FaqPillCloud faqs={page.faqs} headingId="pdf-faq-heading" />
            )}
          </div>
        </details>
      )}
    </section>
  )
}
