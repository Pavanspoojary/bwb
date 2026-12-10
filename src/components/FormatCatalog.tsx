import { useMemo, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { CATALOG } from '../lib/converters/catalog'
import { FILE_CATEGORIES, FILE_GROUPS, formatLabel, normalizeExtension, type FileCategory } from '../lib/converters/file-formats'
import { categoryPath, formatPath, formatSlug, formatFromSlug, pairFromSlug, pairPath, PAIRS, PAIRS_BY_CATEGORY } from '../lib/seo/pages'
import { Link } from '../lib/seo/router'

const POPULAR = ['png-to-jpg', 'heic-to-jpg', 'pdf-to-png', 'mov-to-mp4', 'mp4-to-mp3', 'jpg-to-png', 'csv-to-json', 'json-to-csv']
  .map(pairFromSlug)
  .filter((pair) => pair !== undefined)

const FORMATS = CATALOG.flatMap(({ id, title, families }) =>
  families.flatMap(({ label, exts }) => exts.map((ext) => {
    const canonical = normalizeExtension(ext)
    return { ext, canonical, label, id, title, available: !!formatFromSlug(formatSlug(canonical)) }
  }))
)

const PAIR_PAGE_SIZE = 12
const FORMAT_PAGE_SIZE = 24
const CONTROL = 'min-h-10 rounded-md border border-neutral-700 bg-converter-surface px-3 text-sm text-neutral-200'
const LINK = 'block rounded-sm px-2 py-2.5 text-sm text-neutral-200 hover:bg-neutral-900 hover:text-brand-signal focus-visible:outline-2 focus-visible:outline-brand-signal'
const MORE = 'mt-2 rounded-sm px-2 py-2 text-sm font-medium text-brand-signal hover:underline focus-visible:outline-2 focus-visible:outline-brand-signal'

export function FormatCatalog() {
  const [category, setCategory] = useState<FileCategory | ''>('')
  const [group, setGroup] = useState('')
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('q') ?? ''
  })
  const [pairLimit, setPairLimit] = useState(PAIR_PAGE_SIZE)
  const [formatLimit, setFormatLimit] = useState(FORMAT_PAGE_SIZE)
  const [showUnavailable, setShowUnavailable] = useState(false)

  const needle = query.trim().toLowerCase().replace(/^\./, '')
  const [from, to] = needle.split(/(?:^|\s+)to(?:\s+|$)|\s*(?:->|→)\s*/, 2)
    .map((part) => normalizeExtension(part.trim().replace(/^\./, '')))
  const searching = !!needle
  const pairs = useMemo(() => {
    if (!searching) return category ? PAIRS_BY_CATEGORY[category] : POPULAR
    const candidates = category ? PAIRS_BY_CATEGORY[category] : PAIRS
    const matching = candidates.filter(({ source, target }) => to === undefined
      ? source.includes(from) || target.includes(from)
      : source.includes(from) && target.includes(to))
    const exactMatches = ({ source, target }: typeof PAIRS[number]) =>
      Number(source === from) + Number(target === (to ?? from))
    return matching.sort((a, b) => exactMatches(b) - exactMatches(a))
  }, [category, from, searching, to])

  const formatQuery = to === undefined ? needle : ''
  const formats = useMemo(() => {
    const matches = new Map<string, typeof FORMATS[number]>()
    for (const format of FORMATS) {
      if (!showUnavailable && !format.available && !formatQuery) continue
      if (matches.has(format.ext) || (group && group !== format.id)) continue
      if (
        !formatQuery ||
        format.ext.includes(formatQuery) ||
        format.canonical === from ||
        format.label.toLowerCase().includes(formatQuery) ||
        format.title.toLowerCase().includes(formatQuery)
      ) matches.set(format.ext, format)
    }
    return [...matches.values()]
  }, [formatQuery, from, group, showUnavailable])

  return (
    <section id="capabilities" className="scroll-mt-6 border-t border-neutral-800 pt-6 sm:pt-8" aria-labelledby="formats-heading">
      <h2 id="formats-heading" className="text-xl font-semibold tracking-tight">Browse conversions</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className={`${CONTROL} flex min-w-0 basis-full items-center gap-2 focus-within:outline-2 focus-within:outline-brand-signal sm:flex-1`}>
          <Search className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
          <span className="sr-only">Search conversions and formats</span>
          <input
            type="search"
            placeholder="Try JPEG to PNG or to JSON"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setGroup('')
              setPairLimit(PAIR_PAGE_SIZE)
              setFormatLimit(FORMAT_PAGE_SIZE)
            }}
            className="min-h-10 w-full min-w-0 text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-none"
          />
        </label>
        <select
          aria-label="Conversion category"
          className={`${CONTROL} w-full min-w-0 sm:w-44`}
          value={category}
          onChange={(event) => { setCategory(event.target.value as FileCategory | ''); setPairLimit(PAIR_PAGE_SIZE) }}
        >
          <option value="">All categories</option>
          {FILE_CATEGORIES.map((item) => <option key={item} value={item}>{FILE_GROUPS[item].label}</option>)}
        </select>
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-800 pb-2">
          <h3 className="text-sm font-medium text-neutral-400">
            {searching ? 'Matching conversions' : category ? FILE_GROUPS[category].label : 'Popular conversions'}
          </h3>
          {category && <Link className="text-sm text-brand-signal hover:underline" to={categoryPath(category)}>Browse category</Link>}
        </div>
        {pairs.length ? (
          <ul className="grid grid-cols-2 gap-x-3 sm:grid-cols-3">
            {pairs.slice(0, pairLimit).map(({ source, target, slug }) => (
              <li key={slug} className="border-b border-neutral-800">
                <Link to={pairPath(source, target)} className={LINK}>
                  {formatLabel(source)} <span className="text-neutral-400">to</span> {formatLabel(target)}
                </Link>
              </li>
            ))}
          </ul>
        ) : <p role="status" className="py-3 text-sm text-neutral-400">No matching conversions.</p>}
        {pairs.length > pairLimit && (
          <button type="button" className={MORE} onClick={() => setPairLimit(pairLimit + 48)}>Show more conversions</button>
        )}
      </div>

      <details open={formatQuery && formats.length ? true : undefined} className="group mt-5 border-y border-neutral-800">
        <summary className="flex cursor-pointer items-center justify-between gap-3 py-3.5 text-sm font-medium text-neutral-200 hover:text-brand-signal">
          {formatQuery && formats.length ? 'Matching formats' : 'Format index'}
          <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Format family"
              value={group}
              onChange={(event) => { setGroup(event.target.value); setFormatLimit(FORMAT_PAGE_SIZE) }}
              className={`${CONTROL} max-w-full`}
            >
              <option value="">All format families</option>
              {CATALOG.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
            </select>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-400">
              <input
                type="checkbox"
                checked={showUnavailable}
                onChange={(e) => setShowUnavailable(e.target.checked)}
                className="accent-brand-accent"
              />
              <span>Show unsupported formats</span>
            </label>
          </div>
          <ul aria-label="Formats" className="mt-3 grid grid-cols-2 gap-x-3 sm:grid-cols-4">
            {formats.slice(0, formatLimit).map(({ ext, canonical, label, available }) => (
              <li key={ext} className="border-b border-neutral-800">
                {available ? (
                  <Link to={formatPath(canonical)} className={LINK} title={label}>{ext.toUpperCase()}</Link>
                ) : (
                  <span className="block px-2 py-2.5 text-sm text-neutral-400" title={label}>
                    {ext.toUpperCase()} <small className="text-xs">Unavailable</small>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {!formats.length && <p role="status" className="py-3 text-sm text-neutral-400">No matching formats.</p>}
          {formats.length > formatLimit && (
            <button type="button" className={MORE} onClick={() => setFormatLimit(formatLimit + 96)}>Show more formats</button>
          )}
        </div>
      </details>
    </section>
  )
}
