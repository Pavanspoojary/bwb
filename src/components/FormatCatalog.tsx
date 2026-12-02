import { useState } from 'react'
import { Search } from 'lucide-react'
import { FILE_CATEGORIES, FILE_GROUPS, formatLabel, formatsFor, normalizeExtension, type FileCategory } from '../lib/converters/file-formats'
import type { PreferredFormat } from './FileConverter'

const POPULAR: PreferredFormat[] = [
  { source: 'png', target: 'jpeg' },
  { source: 'webp', target: 'png' },
  { source: 'svg', target: 'png' },
  { source: 'jpeg', target: 'pdf' },
  { source: 'mov', target: 'mp4' },
  { source: 'mp4', target: 'mp3' },
  { source: 'wav', target: 'mp3' },
  { source: 'csv', target: 'json' },
]

export function FormatCatalog({ onPick }: { onPick: (pair: PreferredFormat) => void }) {
  const [category, setCategory] = useState<FileCategory | null>(null)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(8)
  const [from = '', to] = query.trim().toLowerCase().split(/\s+to(?:\s+|$)|\s*(?:->|→)\s*/)
    .map((part) => normalizeExtension(part.replace(/^\./, '').trim()))
  const pairs = !from && to === undefined && !category
    ? POPULAR
    : (category ? [category] : FILE_CATEGORIES).flatMap((group) =>
        FILE_GROUPS[group].inputs.flatMap((source) =>
          formatsFor(group, source).filter((target) => to === undefined
            ? source.includes(from) || target.includes(from)
            : source.includes(from) && target.includes(to)
          ).map((target) => ({ source, target }))
        )
      )

  return (
    <section id="capabilities" className="scroll-mt-6 border-t border-neutral-800 pt-7 sm:pt-9" aria-labelledby="formats-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="formats-heading" className="text-xl font-semibold tracking-tight">Browse conversions</h2>
        <label className="flex w-full items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900/70 px-3 py-2.5 text-neutral-400 focus-within:border-amber-300 sm:w-64">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Search conversions</span>
          <input type="search" placeholder="Try PNG to JPG" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(8) }} className="w-full min-w-0 text-sm text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300" />
        </label>
      </div>
      <div className="my-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by file type">
        {[null, ...FILE_CATEGORIES].map((group) => (
          <button
            type="button"
            key={group ?? 'all'}
            aria-pressed={category === group}
            onClick={() => { setCategory(group); setLimit(8) }}
            className={`rounded-md px-2 py-2 text-sm sm:px-3 ${category === group ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-100'}`}
          >{group ? FILE_GROUPS[group].label : 'Popular'}</button>
        ))}
      </div>
      {pairs.length ? (
        <ul className="grid grid-cols-2 gap-x-3 sm:grid-cols-4">
          {pairs.slice(0, limit).map((pair) => (
            <li key={`${pair.source}-${pair.target}`}>
              <button type="button" onClick={() => onPick(pair)} className="w-full rounded-md px-2 py-2.5 text-left text-sm text-neutral-200 hover:bg-neutral-900 hover:text-amber-200">
                {formatLabel(pair.source)} <span className="text-neutral-400">to</span> {formatLabel(pair.target)}
              </button>
            </li>
          ))}
        </ul>
      ) : <p role="status" className="py-3 text-sm text-neutral-400">No matching conversions.</p>}
      {pairs.length > limit && (
        <button type="button" className="mt-3 rounded-md px-2 py-2 text-sm text-amber-200 hover:bg-neutral-900" onClick={() => setLimit(limit + 24)}>
          Show more conversions
        </button>
      )}
    </section>
  )
}
