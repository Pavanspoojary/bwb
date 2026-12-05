import { useEffect, useState } from 'react'
import {
  CheckSquare,
  ChevronDown,
  Combine,
  FileDown,
  FileImage,
  Grid2x2,
  LockKeyhole,
  PenTool,
  ScanFace,
  ShieldCheck,
} from 'lucide-react'
import { Link, navigate } from '../lib/seo/router'
import { idToolPath, type Page } from '../lib/seo/pages'
import {
  PassportPhotoMaker,
  PhotoSignatureJoiner,
  PrintSheetGenerator,
  SignatureResizer,
} from './id-tools/PhotoTools'
import {
  ImageTargetCompressor,
  PdfTargetCompressor,
  UploadRequirementValidator,
  VisaDimensionChecker,
} from './id-tools/CompressValidateTools'

export type IdToolId =
  | 'passport-photo'
  | 'signature-resizer'
  | 'photo-signature-joiner'
  | 'image-compressor'
  | 'pdf-compressor'
  | 'visa-checker'
  | 'print-sheet'
  | 'upload-validator'

interface IdToolMeta {
  id: IdToolId
  label: string
  short: string
  description: string
  icon: typeof ScanFace
}

const TOOLS: IdToolMeta[] = [
  {
    id: 'passport-photo',
    label: 'Passport photo maker',
    short: 'Passport photo',
    description: 'Crop, align, and export 35x45 mm or 2x2 in passport photos with optional KB cap.',
    icon: ScanFace,
  },
  {
    id: 'signature-resizer',
    label: 'Signature resizer',
    short: 'Signature',
    description: 'Resize signatures for UPSC, SSC, GATE, and passports with paper whitening.',
    icon: PenTool,
  },
  {
    id: 'photo-signature-joiner',
    label: 'Photo and signature joiner',
    short: 'Photo + Sign',
    description: 'Combine photo and signature into one vertical or side-by-side upload file.',
    icon: Combine,
  },
  {
    id: 'image-compressor',
    label: 'Image compressor (20KB / 50KB / 100KB)',
    short: 'Image to KB',
    description: 'Hit exact 20 KB, 50 KB, or 100 KB upload limits using binary-search quality.',
    icon: FileImage,
  },
  {
    id: 'pdf-compressor',
    label: 'PDF compressor to target size',
    short: 'PDF to KB',
    description: 'Compress multi-page PDFs to fit strict 100 KB, 200 KB, or 500 KB portal limits.',
    icon: FileDown,
  },
  {
    id: 'visa-checker',
    label: 'Visa photo dimension checker',
    short: 'Visa checker',
    description: 'Check pixel size, aspect ratio, file size, and background brightness for visas.',
    icon: ShieldCheck,
  },
  {
    id: 'print-sheet',
    label: 'Passport photo printing sheet generator',
    short: 'Print sheet',
    description: 'Tile passport photos onto 4x6, A4, or Letter 300 DPI sheets as PNG or Print PDF.',
    icon: Grid2x2,
  },
  {
    id: 'upload-validator',
    label: 'Document upload requirement validator',
    short: 'Upload check',
    description: 'Validate extension, min/max KB, and dimensions against exam and portal rules.',
    icon: CheckSquare,
  },
]

const VALID_IDS = new Set<IdToolId>(TOOLS.map((t) => t.id))

export function IdSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<IdToolId>(() => {
    if (page?.idTool && VALID_IDS.has(page.idTool as IdToolId)) {
      return page.idTool as IdToolId
    }
    return 'passport-photo'
  })

  useEffect(() => {
    if (page?.idTool && VALID_IDS.has(page.idTool as IdToolId)) {
      setActiveTool(page.idTool as IdToolId)
    }
  }, [page?.idTool])

  const selectTool = (id: IdToolId) => {
    setActiveTool(id)
    navigate(idToolPath(id), { keepScroll: true })
  }

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="id-heading">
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
          id="id-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'ID & exam prep suite'}
        </h1>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="ID and exam prep tools">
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

        {activeTool === 'passport-photo' && <PassportPhotoMaker />}
        {activeTool === 'signature-resizer' && <SignatureResizer />}
        {activeTool === 'photo-signature-joiner' && <PhotoSignatureJoiner />}
        {activeTool === 'image-compressor' && <ImageTargetCompressor />}
        {activeTool === 'pdf-compressor' && <PdfTargetCompressor />}
        {activeTool === 'visa-checker' && <VisaDimensionChecker />}
        {activeTool === 'print-sheet' && <PrintSheetGenerator />}
        {activeTool === 'upload-validator' && <UploadRequirementValidator />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All passport photos, signatures, and documents are processed locally in your browser.</span>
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
              <section aria-labelledby="id-faq-heading" className="border-t border-neutral-800 pt-5">
                <h2 id="id-faq-heading" className="text-base font-medium tracking-tight">Frequently asked questions</h2>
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
