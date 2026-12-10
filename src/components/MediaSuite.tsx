import { useEffect, useState } from 'react'
import { ArrowLeftRight, ChevronDown, Film, Image as ImageIcon, LockKeyhole, Music, Scissors } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { mediaToolPath, type Page } from '../lib/seo/pages'
import { ExtractAudioTool, TrimAudioTool, TrimVideoTool, VideoToGifTool } from './media-tools/MediaToolkit'

export type MediaToolId = 'trim-video' | 'video-to-gif' | 'extract-audio' | 'trim-audio'

const TOOLS: {
  id: MediaToolId
  label: string
  short: string
  description: string
  icon: typeof Scissors
}[] = [
  {
    id: 'trim-video',
    label: 'Trim & Cut Video',
    short: 'Trim Video',
    description: 'Cut MP4, MOV, WebM, or MKV clips locally with fast lossless trim or re-encode.',
    icon: Scissors,
  },
  {
    id: 'video-to-gif',
    label: 'Video to GIF Maker',
    short: 'Video to GIF',
    description: 'Turn short clips into crisp animated GIFs with custom FPS and width.',
    icon: ImageIcon,
  },
  {
    id: 'extract-audio',
    label: 'Extract Audio from Video',
    short: 'Extract Audio',
    description: 'Pull the audio track out of any video file as MP3, WAV, or M4A.',
    icon: Music,
  },
  {
    id: 'trim-audio',
    label: 'Trim Audio & Add Fade',
    short: 'Trim Audio',
    description: 'Cut MP3, WAV, M4A, or OGG clips with optional 1-second fade in and fade out.',
    icon: Film,
  },
]

const VALID_IDS = new Set<MediaToolId>(TOOLS.map((t) => t.id))

export function MediaSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<MediaToolId>(() => {
    if (page?.mediaTool && VALID_IDS.has(page.mediaTool as MediaToolId)) {
      return page.mediaTool as MediaToolId
    }
    return 'trim-video'
  })

  useEffect(() => {
    if (page?.mediaTool && VALID_IDS.has(page.mediaTool as MediaToolId)) {
      setActiveTool(page.mediaTool as MediaToolId)
    }
  }, [page?.mediaTool])

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="media-tools-heading">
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
          id="media-tools-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'Media toolkit'}
        </h1>
      </div>

      <nav className="flex flex-wrap justify-center gap-1.5" aria-label="Media tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeTool
          return (
            <Link
              key={tool.id}
              to={mediaToolPath(tool.id)}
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
          to="/converter/video/"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800/90 bg-neutral-900/40 px-3.5 py-1.5 text-xs font-medium text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-100"
        >
          <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Video Converter</span>
        </Link>
        <Link
          to="/converter/audio/"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800/90 bg-neutral-900/40 px-3.5 py-1.5 text-xs font-medium text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-100"
        >
          <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Audio Converter</span>
        </Link>
      </nav>

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'trim-video' && <TrimVideoTool />}
        {activeTool === 'video-to-gif' && <VideoToGifTool />}
        {activeTool === 'extract-audio' && <ExtractAudioTool />}
        {activeTool === 'trim-audio' && <TrimAudioTool />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All video and audio processing runs locally in your browser with zero uploads.</span>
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
              <section aria-labelledby="media-faq-heading" className="border-t border-neutral-800 pt-5">
                <h2 id="media-faq-heading" className="text-base font-medium tracking-tight">Frequently asked questions</h2>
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
