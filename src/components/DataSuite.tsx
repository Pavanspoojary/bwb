import { useEffect, useState } from 'react'
import { ArrowLeftRight, BarChart3, ChevronDown, Database, LockKeyhole, Table2 } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { dataToolPath, type Page } from '../lib/seo/pages'
import { ChartMakerTool, SqlFormatterTool, TableViewerTool } from './data-tools/DataToolkit'

export type DataToolId = 'table-viewer' | 'chart-maker' | 'sql-formatter'

const TOOLS: {
  id: DataToolId
  label: string
  short: string
  description: string
  icon: typeof Table2
}[] = [
  {
    id: 'table-viewer',
    label: 'CSV & JSON Table Viewer',
    short: 'Table Viewer',
    description: 'Inspect, filter, and sort CSV, TSV, or JSON datasets locally in your browser.',
    icon: Table2,
  },
  {
    id: 'chart-maker',
    label: 'Instant SVG Chart Maker',
    short: 'Chart Maker',
    description: 'Turn label-value pairs or CSV rows into clean bar or line SVG charts offline.',
    icon: BarChart3,
  },
  {
    id: 'sql-formatter',
    label: 'SQL Formatter & Minifier',
    short: 'SQL Formatter',
    description: 'Prettify or minify SQL queries locally without pasting schema details online.',
    icon: Database,
  },
]

const VALID_IDS = new Set<DataToolId>(TOOLS.map((t) => t.id))

export function DataSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<DataToolId>(() => {
    if (page?.dataTool && VALID_IDS.has(page.dataTool as DataToolId)) {
      return page.dataTool as DataToolId
    }
    return 'table-viewer'
  })

  useEffect(() => {
    if (page?.dataTool && VALID_IDS.has(page.dataTool as DataToolId)) {
      setActiveTool(page.dataTool as DataToolId)
    }
  }, [page?.dataTool])

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="data-tools-heading">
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
        <h1 id="data-tools-heading" className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]">
          {page?.h1 ?? 'Data & sheets studio'}
        </h1>
      </div>

      <nav className="flex flex-wrap justify-center gap-1.5" aria-label="Data tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeTool
          return (
            <Link
              key={tool.id}
              to={dataToolPath(tool.id)}
              aria-current={selected ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                selected ? 'bg-brand-accent text-brand-ink' : 'border border-neutral-800/90 bg-neutral-900/40 text-neutral-400 hover:border-neutral-700 hover:text-neutral-100'
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{tool.short}</span>
            </Link>
          )
        })}
        <Link
          to="/converter/data/"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800/90 bg-neutral-900/40 px-3.5 py-1.5 text-xs font-medium text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-100"
        >
          <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Data Converter</span>
        </Link>
      </nav>

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'table-viewer' && <TableViewerTool />}
        {activeTool === 'chart-maker' && <ChartMakerTool />}
        {activeTool === 'sql-formatter' && <SqlFormatterTool />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All CSV, JSON, and SQL data stays locally in your browser with zero uploads.</span>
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
              <section aria-labelledby="data-faq-heading" className="border-t border-neutral-800 pt-5">
                <h2 id="data-faq-heading" className="text-base font-medium tracking-tight">Frequently asked questions</h2>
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
