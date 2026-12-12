import { formatLabel } from './converters/file-formats'
import {
  DATA_TOOLS_SEO,
  DESIGN_TOOLS_SEO,
  DEVICE_TOOLS_SEO,
  DEV_TOOLS_SEO,
  FINANCE_TOOLS_SEO,
  ID_TOOLS_SEO,
  IMAGE_TOOLS_SEO,
  LIVE_FORMATS,
  MEDIA_TOOLS_SEO,
  PAIRS,
  MULTI_PATH,
  PDF_TOOLS_SEO,
  POPULAR,
  PRIVACY_TOOLS_SEO,
  TEXT_TOOLS_SEO,
  dataToolPath,
  designToolPath,
  deviceToolPath,
  financeToolPath,
  formatPath,
  idToolPath,
  imageToolPath,
  mediaToolPath,
  pairPath,
  pdfToolPath,
  privacyToolPath,
  textToolPath,
  toolPath,
} from './seo/pages'

export interface SearchEntry {
  id: string
  title: string
  category: string
  to: string
  keywords: string
}

function buildCoreSearchIndex(): SearchEntry[] {
  const byPath = new Map<string, SearchEntry>()
  const add = (entry: SearchEntry) => {
    if (!byPath.has(entry.to)) byPath.set(entry.to, entry)
  }

  add({ id: 'multi-format-image', title: 'Multi-format image converter', category: 'convert', to: MULTI_PATH, keywords: 'export jpg png webp zip multiple formats' })
  for (const t of PDF_TOOLS_SEO) add({ id: `pdf-${t.id}`, title: t.name, category: 'pdf', to: pdfToolPath(t.id), keywords: t.description })
  for (const t of IMAGE_TOOLS_SEO) add({ id: `img-${t.id}`, title: t.name, category: 'image', to: imageToolPath(t.id), keywords: t.description })
  for (const t of MEDIA_TOOLS_SEO) add({ id: `med-${t.id}`, title: t.name, category: 'media', to: mediaToolPath(t.id), keywords: t.description })
  for (const t of DEV_TOOLS_SEO) add({ id: `dev-${t.id}`, title: t.name, category: 'dev', to: toolPath(t.id), keywords: t.description })
  for (const t of ID_TOOLS_SEO) add({ id: `id-${t.id}`, title: t.name, category: 'id & exam', to: idToolPath(t.id), keywords: t.description })
  for (const t of PRIVACY_TOOLS_SEO) add({ id: `priv-${t.id}`, title: t.name, category: 'privacy', to: privacyToolPath(t.id), keywords: t.description })
  for (const t of DEVICE_TOOLS_SEO) add({ id: `hw-${t.id}`, title: t.name, category: 'device', to: deviceToolPath(t.id), keywords: t.description })
  for (const t of FINANCE_TOOLS_SEO) add({ id: `fin-${t.id}`, title: t.name, category: 'finance', to: financeToolPath(t.id), keywords: t.description })
  for (const t of TEXT_TOOLS_SEO) add({ id: `txt-${t.id}`, title: t.name, category: 'text', to: textToolPath(t.id), keywords: t.description })
  for (const t of DESIGN_TOOLS_SEO) add({ id: `des-${t.id}`, title: t.name, category: 'design', to: designToolPath(t.id), keywords: t.description })
  for (const t of DATA_TOOLS_SEO) add({ id: `dat-${t.id}`, title: t.name, category: 'data', to: dataToolPath(t.id), keywords: t.description })
  add({
    id: 'advertise',
    title: 'Advertise & Sponsor ($29/mo)',
    category: 'site',
    to: '/advertise/',
    keywords: 'advertise sponsor ad slot sponsorship media kit traffic buy ad',
  })
  for (const [s, t] of POPULAR) {
    const label = `${formatLabel(s)} to ${formatLabel(t)}`
    add({ id: `pop-${s}-${t}`, title: label, category: 'convert', to: pairPath(s, t), keywords: `${s} ${t} convert ${s} to ${t}` })
  }
  for (const ext of LIVE_FORMATS) {
    const label = `${formatLabel(ext)} Converter`
    add({ id: `fmt-${ext}`, title: label, category: 'format', to: formatPath(ext), keywords: `${ext} format convert` })
  }
  return Array.from(byPath.values())
}

const CORE_SEARCH_ENTRIES = buildCoreSearchIndex()

function scoreSearchEntry(entry: SearchEntry, q: string, tokens: string[]): number {
  const title = entry.title.toLowerCase()
  const kw = entry.keywords.toLowerCase() + ' ' + entry.id.replaceAll('-', ' ')
  if (title === q) return 120
  if (title.startsWith(q)) return 95
  if (tokens.length > 1 && tokens.every((tok) => title.includes(tok))) return 85
  if (title.includes(q)) return 70
  if (tokens.every((tok) => title.includes(tok) || kw.includes(tok))) return 35
  return 0
}

export function searchSite(
  rawQuery: string,
  options: { limit?: number; baseEntries?: SearchEntry[] } = {},
): SearchEntry[] {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return []
  const limit = options.limit ?? 7
  const tokens = q.split(/\s+/).filter(Boolean)

  const pairMatch = /^([a-z0-9]+)\s*(?:to|->|>|\s)\s*([a-z0-9]+)$/.exec(q)
  const directPairs: SearchEntry[] = []
  if (pairMatch) {
    const [, srcQ, dstQ] = pairMatch
    const normalize = (s: string) => (s === 'jpg' ? 'jpeg' : s)
    const sNorm = normalize(srcQ)
    const dNorm = normalize(dstQ)
    for (const p of PAIRS) {
      if ((p.source === sNorm || p.source.startsWith(srcQ)) && (p.target === dNorm || p.target.startsWith(dstQ))) {
        directPairs.push({
          id: `pair-${p.slug}`,
          title: `${formatLabel(p.source)} to ${formatLabel(p.target)}`,
          category: 'convert',
          to: pairPath(p.source, p.target),
          keywords: '',
        })
        if (directPairs.length >= 4) break
      }
    }
  }

  const pool = options.baseEntries?.length
    ? [...options.baseEntries, ...CORE_SEARCH_ENTRIES]
    : CORE_SEARCH_ENTRIES

  const scored = pool
    .map((entry) => ({ entry, score: scoreSearchEntry(entry, q, tokens) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.length - b.entry.title.length)
    .map((x) => x.entry)

  const seen = new Set<string>()
  const merged: SearchEntry[] = []
  for (const item of [...directPairs, ...scored]) {
    if (seen.has(item.to)) continue
    seen.add(item.to)
    merged.push(item)
    if (merged.length >= limit) break
  }
  return merged
}
