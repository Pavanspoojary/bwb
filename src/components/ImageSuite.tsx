import { Grid2X2 as ContactSheetIcon } from 'lucide-react'
import { ContactSheet } from './utilities/Pictures'
import { useEffect, useState } from 'react'
import { ArrowLeftRight, ChevronDown, Crop, Eraser, Frame, LockKeyhole, Minimize2, Palette, Spline } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { imageToolPath, type Page } from '../lib/seo/pages'
import { FaqPillCloud } from './FaqPillCloud'
import { SuiteToolNav } from './SuiteToolNav'
import { BatchCompressImageTool, ColorPaletteTool, CropImageTool, ScreenshotMockupTool, TransparentPngTool } from './image-tools/ImageToolkit'

export type ImageToolId = 'contact-sheet' | 'compress-image' | 'crop-image' | 'screenshot-mockup' | 'transparent-png' | 'color-palette'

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
  {
    id: 'transparent-png',
    label: 'Transparent PNG Background Remover',
    short: 'Transparent PNG',
    description: 'Click any background color to key it out with tolerance controls and export a transparent PNG.',
    icon: Eraser,
  },
  {
    id: 'color-palette',
    label: 'Image Color Palette Extractor',
    short: 'Color Palette',
    description: 'Extract dominant HEX and RGB color swatches plus CSS custom properties from any image.',
    icon: Palette,
  },
  {
    id: 'contact-sheet',
    label: 'Contact sheet maker',
    short: 'Contact sheet maker',
    description: 'Arrange photos in a printable grid with filename labels. Choose the column count, preview the layout and download a PNG.',
    icon: ContactSheetIcon,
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

      <SuiteToolNav
        label="Image tools"
        tools={TOOLS}
        activeId={activeTool}
        getHref={imageToolPath}
        extraLinks={[
          { to: '/converter/images/', label: 'Image Converter', icon: ArrowLeftRight },
          { to: '/vectorizer/', label: 'Vectorizer', icon: Spline },
        ]}
      />

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'contact-sheet' && <ContactSheet />}
        {activeTool === 'compress-image' && <BatchCompressImageTool defaultTargetKb={page?.preset?.targetKb} />}
        {activeTool === 'crop-image' && <CropImageTool />}
        {activeTool === 'screenshot-mockup' && <ScreenshotMockupTool />}
        {activeTool === 'transparent-png' && <TransparentPngTool />}
        {activeTool === 'color-palette' && <ColorPaletteTool />}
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
