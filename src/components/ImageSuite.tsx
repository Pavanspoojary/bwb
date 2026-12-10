import { useEffect, useState } from 'react'
import { ArrowLeftRight, ChevronDown, Crop, Frame, LockKeyhole, Minimize2, Spline } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { imageToolPath, type Page } from '../lib/seo/pages'
import { FaqPillCloud } from './FaqPillCloud'
import { BatchCompressImageTool, CropImageTool, ScreenshotMockupTool } from './image-tools/ImageToolkit'

export type ImageToolId = 'compress-image' | 'crop-image' | 'screenshot-mockup'

const TOOLS: {
  id: ImageToolId
  label: string
  short: string
  description: string
  icon: typeof Minimize2
}[] = [
  {
    id: 'compress-image',
    label: 'Batch Image Compressor',
    short: 'Compress',
    description: 'Shrink PNG, JPG, WebP, or AVIF files locally in bulk and download as a ZIP.',
    icon: Minimize2,
  },
  {
    id: 'crop-image',
    label: 'Image Cropper',
    short: 'Crop Image',
    description: 'Crop photos to 1:1, 16:9, 4:5, 9:16, circle, or freeform dimensions.',
    icon: Crop,
  },
  {
    id: 'screenshot-mockup',
    label: 'Screenshot Mockup Beautifier',
    short: 'Mockup Frame',
    description: 'Wrap screenshots in macOS frames with gradient backgrounds, padding, and shadow.',
    icon: Frame,
  },
]

const VALID_IDS = new Set<ImageToolId>(TOOLS.map((t) => t.id))

export function ImageSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<ImageToolId>(() => {
    if (page?.imageTool && VALID_IDS.has(page.imageTool as ImageToolId)) {
      return page.imageTool as ImageToolId
    }
    return 'compress-image'
  })

  useEffect(() => {
    if (page?.imageTool && VALID_IDS.has(page.imageTool as ImageToolId)) {
      setActiveTool(page.imageTool as ImageToolId)
    }
  }, [page?.imageTool])

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="image-tools-heading">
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
          id="image-tools-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'Image toolkit'}
        </h1>
      </div>

      <nav className="flex flex-wrap justify-center gap-1.5" aria-label="Image tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeTool
          return (
            <Link
              key={tool.id}
              to={imageToolPath(tool.id)}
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
        <Link
          to="/converter/images/"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800/90 bg-neutral-900/40 px-3.5 py-1.5 text-xs font-medium text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-100"
        >
          <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Image Converter</span>
        </Link>
        <Link
          to="/vectorizer/"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800/90 bg-neutral-900/40 px-3.5 py-1.5 text-xs font-medium text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-100"
        >
          <Spline className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Vectorizer</span>
        </Link>
      </nav>

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'compress-image' && <BatchCompressImageTool />}
        {activeTool === 'crop-image' && <CropImageTool />}
        {activeTool === 'screenshot-mockup' && <ScreenshotMockupTool />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All images are processed locally in your browser with zero uploads.</span>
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
              <FaqPillCloud faqs={page.faqs} headingId="image-faq-heading" />
            )}
          </div>
        </details>
      )}
    </section>
  )
}
