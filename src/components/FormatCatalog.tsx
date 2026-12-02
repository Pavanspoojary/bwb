import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { CATALOG, CATALOG_EXTENSION_COUNT, CATALOG_GROUP_EXTENSIONS } from '../lib/converters/catalog'
import {
  CONVERSION_COUNT,
  FILE_CATEGORIES,
  FILE_GROUPS,
  fileCategory,
  formatLabel,
  formatsFor,
  normalizeExtension,
  type FileCategory,
} from '../lib/converters/file-formats'
import { Link } from '../lib/seo/router.tsx'
import { formatPath, pairPath } from '../lib/seo/pages.ts'

const POPULAR: { source: string; target: string }[] = [
  { source: 'png', target: 'jpeg' },
  { source: 'webp', target: 'png' },
  { source: 'svg', target: 'png' },
  { source: 'heic', target: 'jpeg' },
  { source: 'jpeg', target: 'pdf' },
  { source: 'mov', target: 'mp4' },
  { source: 'mp4', target: 'mp3' },
  { source: 'wav', target: 'mp3' },
  { source: 'docx', target: 'txt' },
  { source: 'epub', target: 'md' },
  { source: 'xlsx', target: 'csv' },
  { source: 'csv', target: 'json' },
  { source: 'eml', target: 'txt' },
  { source: 'srt', target: 'vtt' },
  { source: 'glb', target: 'obj' },
]

interface Row {
  ext: string
  canonical: string
  family: string
  group: string
  category?: FileCategory
}

const ROWS: Row[] = CATALOG.flatMap((group) =>
  group.families.flatMap((family) =>
    family.exts.map((ext) => {
      const canonical = normalizeExtension(ext)
      return {
        ext,
        canonical,
        family: family.label,
        group: group.title,
        category: fileCategory(canonical),
      }
    })
  )
)

export function FormatCatalog() {
  const [category, setCategory] = useState<FileCategory | null>(null)
  const [groupId, setGroupId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(24)

  const searching = query.trim().length > 0 || groupId !== null

  const pairs = useMemo(() => {
    const [from = '', to] = query.trim().toLowerCase().split(/\s+to(?:\s+|$)|\s*(?:->|→)\s*/)
      .map((part) => normalizeExtension(part.replace(/^\./, '').trim()))
    if (category) {
      return FILE_GROUPS[category].inputs.flatMap((source) =>
        formatsFor(category, source)
          .filter((target) => to === undefined ? `${source} ${target}`.includes(from) : source.includes(from) && target.includes(to))
          .map((target) => ({ source, target }))
      )
    }
    return FILE_CATEGORIES.flatMap((group) =>
      FILE_GROUPS[group].inputs.flatMap((source) =>
        formatsFor(group, source)
          .filter((target) => to === undefined ? `${source} ${target}`.includes(from) : source.includes(from) && target.includes(to))
          .map((target) => ({ source, target }))
      )
    )
  }, [category, query])

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase().replace(/^\./, '')
    return ROWS.filter((row) => {
      if (groupId && row.group !== CATALOG.find((group) => group.id === groupId)?.title) return false
      if (!needle) return true
      return row.ext.includes(needle) || row.family.toLowerCase().includes(needle) || row.group.toLowerCase().includes(needle)
    })
  }, [query, groupId])

  const groupTitle = CATALOG.find((group) => group.id === groupId)?.title

  return (
    <section id="capabilities" className="scroll-mt-6 border-t border-neutral-800 pt-7 sm:pt-9" aria-labelledby="formats-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="formats-heading" className="text-xl font-semibold tracking-tight">Browse formats</h2>
          <p className="mt-1 text-sm text-neutral-400">
            {CATALOG_EXTENSION_COUNT.toLocaleString('en-US')} formats · {CONVERSION_COUNT.toLocaleString('en-US')} conversions in your browser.
          </p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900/70 px-3 py-2.5 text-neutral-400 focus-within:border-brand-signal sm:w-72">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Search formats</span>
          <input
            type="search"
            placeholder="Try heic, epub or PNG to JPG"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setLimit(24) }}
            className="w-full min-w-0 text-sm text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-signal"
          />
        </label>
      </div>

      {!searching && (
        <>
          <div className="my-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by file type">
            {[null, ...FILE_CATEGORIES].map((group) => (
              <button
                type="button"
                key={group ?? 'popular'}
                aria-pressed={category === group}
                onClick={() => { setCategory(group); setLimit(24) }}
                className={`rounded-md px-2 py-2 text-sm sm:px-3 ${category === group ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-100'}`}
              >{group ? FILE_GROUPS[group].label : 'Popular'}</button>
            ))}
          </div>

          {!category ? (
            <ul className="grid grid-cols-2 gap-x-3 sm:grid-cols-4">
              {POPULAR.filter((pair) => fileCategory(pair.source)).map((pair) => (
                <li key={`${pair.source}-${pair.target}`}>
                  <Link to={pairPath(pair.source, pair.target)} className="block rounded-md px-2 py-2.5 text-left text-sm text-neutral-200 hover:bg-neutral-900 hover:text-brand-signal">
                    {formatLabel(pair.source)} <span className="text-neutral-400">to</span> {formatLabel(pair.target)}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 sm:grid-cols-4">
              {pairs.slice(0, limit).map((pair) => (
                <li key={`${pair.source}-${pair.target}`}>
                  <Link to={pairPath(pair.source, pair.target)} className="block rounded-md px-2 py-2.5 text-left text-sm text-neutral-200 hover:bg-neutral-900 hover:text-brand-signal">
                    {formatLabel(pair.source)} <span className="text-neutral-400">to</span> {formatLabel(pair.target)}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {category && pairs.length === 0 && (
            <p role="status" className="py-3 text-sm text-neutral-400">No matching conversions.</p>
          )}
          {category && pairs.length > limit && (
            <button type="button" className="mt-3 rounded-md px-2 py-2 text-sm text-brand-signal hover:bg-neutral-900" onClick={() => setLimit(limit + 48)}>
              Show more conversions
            </button>
          )}
        </>
      )}

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-medium text-neutral-300">Format index</h3>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by format family">
            <button
              type="button"
              aria-pressed={groupId === null}
              onClick={() => { setGroupId(null); setLimit(24) }}
              className={`rounded-md px-2 py-1 text-xs ${groupId === null ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-200'}`}
            >All groups</button>
            {CATALOG_GROUP_EXTENSIONS.map((group) => (
              <button
                type="button"
                key={group.id}
                aria-pressed={groupId === group.id}
                onClick={() => { setGroupId(group.id); setLimit(48) }}
                className={`rounded-md px-2 py-1 text-xs ${groupId === group.id ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-200'}`}
              >{group.title.split(/[,(&]/)[0].trim()} <span className="text-neutral-500">{group.count}</span></button>
            ))}
          </div>
        </div>

        {groupTitle && <p className="mt-3 text-xs text-neutral-400">{CATALOG.find((group) => group.id === groupId)?.blurb}</p>}

        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {rows.slice(0, limit).map((row) => {
            const className = `flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left text-xs ${
              row.category
                ? 'border-neutral-800 bg-neutral-900/60 text-neutral-200 hover:border-brand-signal/60 hover:text-brand-signal'
                : 'cursor-default border-neutral-900 bg-neutral-900/30 text-neutral-500'
            }`
            const content = (
              <>
                <span className="truncate font-mono text-[11px]">{row.ext.toUpperCase()}</span>
                <span className={`shrink-0 rounded px-1 py-0.5 text-[10px] ${row.category ? 'bg-brand-accent/15 text-brand-signal' : 'bg-neutral-800 text-neutral-500'}`}>
                  {row.category ? 'live' : 'indexed'}
                </span>
              </>
            )
            return (
              <li key={`${row.group}-${row.ext}`}>
                {row.category ? (
                  <Link to={formatPath(row.canonical)} title={`${row.ext.toUpperCase()} · ${row.family} converter`} className={className}>{content}</Link>
                ) : (
                  <span className={className} title={`${row.ext.toUpperCase()} · ${row.family} — recognised, no in-browser engine yet`}>{content}</span>
                )}
              </li>
            )
          })}
        </ul>

        {rows.length === 0 && <p role="status" className="py-3 text-sm text-neutral-400">No format matches “{query}”.</p>}
        {rows.length > limit && (
          <button type="button" className="mt-3 rounded-md px-2 py-2 text-sm text-brand-signal hover:bg-neutral-900" onClick={() => setLimit(limit + 96)}>
            Show more formats ({rows.length - limit} left)
          </button>
        )}
      </div>
    </section>
  )
}
