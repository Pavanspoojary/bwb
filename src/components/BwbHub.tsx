import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  CheckCircle2,
  FileCode2,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Music,
  Palette,
  Search,
} from 'lucide-react'
import { Link } from '../lib/seo/router'
import { CONVERSION_COUNT } from '../lib/converters/file-formats'
import { Badge, Bar, Collapse, Roll, Stage, Window, type Act } from '../kit'

type ToolFilter = 'all' | 'pdf' | 'image' | 'video' | 'audio' | 'data'

interface HubTool {
  id: string
  title: string
  description: string
  to: string
  category: Exclude<ToolFilter, 'all'>
  keywords: string
  icon: typeof Layers
  accentClass: string
}

const HUB_TOOLS: HubTool[] = [
  {
    id: 'all-converter',
    title: 'All-Type File Converter',
    description: `${CONVERSION_COUNT.toLocaleString('en-US')} local conversions across every format.`,
    to: '/converter/',
    category: 'image',
    keywords: 'all file converter convert anything png jpg pdf mp4',
    icon: Layers,
    accentClass: 'text-amber-300 border-amber-300/25 bg-amber-300/10',
  },
  {
    id: 'pdf-converter',
    title: 'PDF Converter',
    description: 'Convert PDFs to PNG, JPG, text or Markdown.',
    to: '/format/pdf/',
    category: 'pdf',
    keywords: 'pdf document extract image png jpg txt md',
    icon: FileText,
    accentClass: 'text-rose-300 border-rose-300/25 bg-rose-300/10',
  },
  {
    id: 'image-converter',
    title: 'Image Converter',
    description: 'Smaller files in WebP, AVIF, PNG, JPG & SVG.',
    to: '/converter/images/',
    category: 'image',
    keywords: 'image compressor resize webp avif png jpg svg heic',
    icon: ImageIcon,
    accentClass: 'text-sky-300 border-sky-300/25 bg-sky-300/10',
  },
  {
    id: 'video-converter',
    title: 'Video Converter',
    description: 'Convert MP4, MOV, WebM, MKV or export GIF.',
    to: '/converter/video/',
    category: 'video',
    keywords: 'video mp4 mov webm mkv gif clip',
    icon: Film,
    accentClass: 'text-orange-300 border-orange-300/25 bg-orange-300/10',
  },
  {
    id: 'audio-converter',
    title: 'Audio Converter',
    description: 'Transcode MP3, WAV, FLAC, M4A, OGG & Opus.',
    to: '/converter/audio/',
    category: 'audio',
    keywords: 'audio mp3 wav flac m4a ogg opus sound',
    icon: Music,
    accentClass: 'text-emerald-300 border-emerald-300/25 bg-emerald-300/10',
  },
  {
    id: 'data-bridge',
    title: 'JSON & Data Bridge',
    description: 'Cleanly map JSON, YAML, CSV, TOML, SQL & XML.',
    to: '/converter/data/',
    category: 'data',
    keywords: 'json yaml csv tsv toml ini sql xml env data developer',
    icon: FileCode2,
    accentClass: 'text-cyan-300 border-cyan-300/25 bg-cyan-300/10',
  },
  {
    id: 'doc-tools',
    title: 'Document Converter',
    description: 'Convert DOCX, RTF, Markdown & HTML to PDF.',
    to: '/converter/documents/',
    category: 'pdf',
    keywords: 'docx rtf markdown html txt pdf document',
    icon: FileText,
    accentClass: 'text-amber-200 border-amber-200/25 bg-amber-200/10',
  },
  {
    id: 'dev-workbench',
    title: 'Color, Hash & Unit Lab',
    description: 'OKLCH swatches, SHA-256, JWT decode & timestamps.',
    to: '/converter/#tools',
    category: 'data',
    keywords: 'color palette oklch hex sha256 jwt base64 units time developer',
    icon: Palette,
    accentClass: 'text-pink-300 border-pink-300/25 bg-pink-300/10',
  },
]

const FILTERS: { id: ToolFilter; label: string }[] = [
  { id: 'all', label: 'All tools' },
  { id: 'pdf', label: 'PDF' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' },
  { id: 'data', label: 'Data' },
]

type DemoState = { done: boolean; kb: number }

async function demoScript(a: Act<DemoState>) {
  await a.wait(700)
  await a.move('demo-target')
  await a.click('demo-target')
  a.put({ done: true, kb: 142 })
  await a.wait(2200)
  a.put({ done: false, kb: 840 })
  await a.wait(400)
}

function HubStagePreview() {
  return (
    <div className="mt-10 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
      <Stage<DemoState>
        width={720}
        height={240}
        compact={{ below: 520, width: 358, height: 220 }}
        theme="dark"
        initial={{ done: false, kb: 840 }}
        poster={{ done: true, kb: 142 }}
        script={demoScript}
      >
        {(s) => (
          <Window
            url="builtwhilebroke.tech/converter"
            style={{ position: 'absolute', left: 20, top: 18, width: 680, height: 220 }}
          >
            <div className="flex flex-col gap-3 p-4 text-neutral-100">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-neutral-200">Local Conversion Queue</span>
                <span
                  data-target="demo-target"
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    s.done ? 'bg-amber-300/15 text-amber-300' : 'bg-amber-300 text-neutral-950'
                  }`}
                >
                  {s.done ? 'Ready' : 'Convert'}
                </span>
              </div>
              <div className="divide-y divide-neutral-800/80 rounded-lg border border-neutral-800 bg-neutral-950/80">
                <div className="grid grid-cols-[minmax(0,1fr)_80px_76px] items-center gap-3 px-3 py-2.5 text-xs">
                  <span className="truncate font-medium text-neutral-100">
                    {s.done ? 'launch-hero.webp' : 'launch-hero.png'}
                  </span>
                  <span className="text-right font-mono text-neutral-400">
                    <Roll>{String(s.kb)}</Roll> KB
                  </span>
                  <span className="flex justify-end">
                    <Badge tone={s.done ? 'success' : 'neutral'}>{s.done ? 'Done' : 'Queued'}</Badge>
                  </span>
                </div>
                <Collapse open={s.done} reveal="drop">
                  <div className="grid grid-cols-[minmax(0,1fr)_80px_76px] items-center gap-3 px-3 py-2 text-[11px] text-neutral-400">
                    <span>-83% smaller · 0 bytes uploaded</span>
                    <span className="text-right font-mono text-amber-300">14 ms</span>
                    <span className="flex justify-end">
                      <Badge tone="accent">Local</Badge>
                    </span>
                  </div>
                </Collapse>
                <div className="grid grid-cols-[minmax(0,1fr)_80px_76px] items-center gap-3 px-3 py-2.5">
                  <Bar w={132} h={8} r={4} tone={2} />
                  <div className="flex justify-end"><Bar w={40} h={7} r={3.5} tone={1} /></div>
                  <div className="flex justify-end"><Bar w={44} h={16} r={8} tone={1} /></div>
                </div>
              </div>
            </div>
          </Window>
        )}
      </Stage>
    </div>
  )
}

export function BwbHub() {
  const [filter, setFilter] = useState<ToolFilter>('all')
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase()
    return HUB_TOOLS.filter((tool) => {
      if (filter !== 'all' && tool.category !== filter) return false
      if (!q) return true
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q)
      )
    })
  }, [filter, query])

  return (
    <section className="pb-12 pt-10 sm:pb-16 sm:pt-14" aria-labelledby="hub-heading">
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.14em] text-amber-300">
          Free tools. Zero nonsense.
        </p>
        <h1
          id="hub-heading"
          className="text-[clamp(2.25rem,6.5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-neutral-100"
        >
          Everything you need. Nothing to pay.
        </h1>
        <p className="mt-4 text-sm sm:text-base text-neutral-400">
          Convert, create, compress and build.
        </p>

        <label className="mt-7 flex items-center gap-3 rounded-xl border border-neutral-800 bg-converter-surface px-4 py-3 text-neutral-400 transition-colors focus-within:border-amber-300/70">
          <Search className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
          <span className="sr-only">Find a tool</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a tool..."
            className="w-full min-w-0 bg-transparent text-sm text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-[11px] text-neutral-400">
            Cmd K
          </kbd>
        </label>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-2" role="group" aria-label="Filter tools by category">
        {FILTERS.map((item) => {
          const active = filter === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                active
                  ? 'bg-amber-300 font-semibold text-neutral-950'
                  : 'border border-neutral-800 bg-converter-surface text-neutral-300 hover:border-neutral-700 hover:text-neutral-100'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-neutral-200">Popular tools</h2>
          <Link to="/converter/" className="text-xs font-medium text-amber-300 hover:underline">
            Open full converter
          </Link>
        </div>

        {visibleTools.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleTools.map((tool) => {
              const Icon = tool.icon
              return (
                <Link
                  key={tool.id}
                  to={tool.to}
                  className="group flex flex-col justify-between gap-4 rounded-xl border border-neutral-800 bg-converter-surface p-5 transition-[border-color,background-color] duration-150 ease-out hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className={`grid size-9 place-items-center rounded-lg border ${tool.accentClass}`}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="size-4 text-neutral-500 transition-[color,transform] duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-300"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-neutral-100">{tool.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400">{tool.description}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-neutral-800 bg-converter-surface p-6 text-center text-sm text-neutral-400">
            No matching tools.{' '}
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setFilter('all')
              }}
              className="text-amber-300 underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      <HubStagePreview />

      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-neutral-400">
        <CheckCircle2 className="size-3.5 text-amber-300" aria-hidden="true" />
        <span>Free · No signup · No nonsense</span>
      </p>
    </section>
  )
}
