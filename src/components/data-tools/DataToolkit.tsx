import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { FileDropzone } from '../FileDropzone'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 1400)
      }}
      className={SECONDARY_BTN}
    >
      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') { cell += '"'; i++ }
      else inQuotes = !inQuotes
    } else if ((ch === ',' || ch === '\t') && !inQuotes) {
      row.push(cell.trim())
      cell = ''
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell.trim())
      if (row.some((c) => c !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  if (row.some((c) => c !== '')) rows.push(row)
  return rows
}

/* ----------------------------------------------------- CSV / JSON Table --- */

export function TableViewerTool() {
  const [raw, setRaw] = useState('name,role,score\nAlice,Engineer,94\nBob,Designer,88\nCarol,PM,91\nDave,Analyst,86')
  const [filter, setFilter] = useState('')
  const [sortCol, setSortCol] = useState<number | null>(null)
  const [sortAsc, setSortAsc] = useState(true)

  const { headers, rows } = useMemo(() => {
    const trimmed = raw.trim()
    if (!trimmed) return { headers: [] as string[], rows: [] as string[][] }
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown
        const arr = Array.isArray(parsed) ? parsed : [parsed]
        const keys = Array.from(new Set(arr.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r as Record<string, unknown>) : []))))
        return {
          headers: keys,
          rows: arr.map((r) => keys.map((k) => String((r as Record<string, unknown>)?.[k] ?? ''))),
        }
      } catch {
        // fallback to CSV
      }
    }
    const all = parseCsvRows(trimmed)
    return { headers: all[0] ?? [], rows: all.slice(1) }
  }, [raw])

  const visibleRows = useMemo(() => {
    const q = filter.trim().toLowerCase()
    const filtered = q ? rows.filter((r) => r.some((c) => c.toLowerCase().includes(q))) : rows
    if (sortCol === null) return filtered
    return [...filtered].sort((a, b) => {
      const av = a[sortCol] ?? ''
      const bv = b[sortCol] ?? ''
      const an = Number(av)
      const bn = Number(bv)
      const cmp = !Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '' ? an - bn : av.localeCompare(bv)
      return sortAsc ? cmp : -cmp
    })
  }, [rows, filter, sortCol, sortAsc])

  return (
    <div className="space-y-4">
      <FileDropzone
        accept=".csv,.tsv,.json,.txt"
        compact
        label="Load CSV / TSV / JSON"
        hint="or paste structured data below to filter and sort"
        onFiles={(files) => { const f = files[0]; if (f) void f.text().then(setRaw) }}
      />
      <textarea
        aria-label="Raw CSV or JSON data"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        rows={5}
        className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter rows..." aria-label="Filter rows" className={`${CONTROL} w-56`} />
        <span className="text-xs text-neutral-400">{visibleRows.length} of {rows.length} rows</span>
      </div>
      {headers.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-xl border border-neutral-800 bg-neutral-950">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-neutral-900 text-neutral-200">
              <tr>
                {headers.map((h, i) => (
                  <th key={`${h}-${i}`} className="border-b border-neutral-800 px-3 py-2 font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        if (sortCol === i) setSortAsc((s) => !s)
                        else { setSortCol(i); setSortAsc(true) }
                      }}
                      className="flex items-center gap-1 hover:text-white"
                    >
                      <span>{h}</span>
                      {sortCol === i && <span>{sortAsc ? '↑' : '↓'}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {visibleRows.map((r, ri) => (
                <tr key={ri} className="hover:bg-neutral-900/50">
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3 py-2 text-neutral-300">{r[ci] ?? ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------- Instant Chart Maker -- */

export function ChartMakerTool() {
  const [raw, setRaw] = useState('Mon,42\nTue,68\nWed,55\nThu,84\nFri,73')
  const [kind, setKind] = useState<'bar' | 'line'>('bar')
  const [color, setColor] = useState('#38bdf8')
  const [outUrl, setOutUrl] = useState('')

  const points = useMemo(() => {
    return parseCsvRows(raw)
      .filter((r) => r.length >= 2 && !Number.isNaN(Number(r[1])))
      .slice(0, 20)
      .map((r) => ({ label: r[0], value: Number(r[1]) }))
  }, [raw])

  const svg = useMemo(() => {
    const w = 640
    const h = 300
    const pad = 42
    const max = Math.max(1, ...points.map((p) => p.value))
    const plotW = w - pad * 2
    const plotH = h - pad * 2
    const step = points.length ? plotW / points.length : plotW

    const bars = points
      .map((p, i) => {
        const bh = (p.value / max) * plotH
        const x = pad + i * step + step * 0.18
        const bw = Math.max(8, step * 0.64)
        const y = pad + plotH - bh
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${color}" />`
      })
      .join('')

    const linePts = points
      .map((p, i) => {
        const x = pad + i * step + step / 2
        const y = pad + plotH - (p.value / max) * plotH
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')

    const labels = points
      .map((p, i) => {
        const x = pad + i * step + step / 2
        return `<text x="${x.toFixed(1)}" y="${h - 14}" text-anchor="middle" fill="#a3a3a3" font-size="11" font-family="sans-serif">${p.label.replace(/[<>&]/g, '')}</text>`
      })
      .join('')

    const shape =
      kind === 'bar'
        ? bars
        : `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${linePts}" />`

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="background:#0a0a0a">${shape}${labels}</svg>`
  }, [points, kind, color])

  useEffect(() => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    setOutUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [svg])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Chart type" value={kind} onChange={(e) => setKind(e.target.value as 'bar' | 'line')} className={CONTROL}>
          <option value="bar">Bar chart</option>
          <option value="line">Line chart</option>
        </select>
        <label className="flex items-center gap-1.5 text-xs text-neutral-400">
          <span>Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
        </label>
        {outUrl && (
          <a href={outUrl} download="chart.svg" className={`${PRIMARY_BTN} ml-auto`}>
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download SVG</span>
          </a>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)]">
        <textarea aria-label="Label and value pairs" value={raw} onChange={(e) => setRaw(e.target.value)} rows={8} className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal" />
        <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 p-2">
          <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full" />
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------- SQL Formatter --- */

const SQL_CLAUSES = ['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET']

export function SqlFormatterTool() {
  const [sql, setSql] = useState('select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = 1 group by u.id, u.name order by orders desc limit 20;')
  const [mode, setMode] = useState<'format' | 'minify'>('format')

  const output = useMemo(() => {
    const clean = sql.trim().replace(/\s+/g, ' ')
    if (!clean) return ''
    if (mode === 'minify') return clean
    let out = clean
    for (const kw of SQL_CLAUSES) {
      const re = new RegExp(`\\b${kw}\\b`, 'gi')
      out = out.replace(re, `\n${kw}`)
    }
    return out
      .replace(/,\s*/g, ',\n  ')
      .trim()
  }, [sql, mode])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="SQL mode" value={mode} onChange={(e) => setMode(e.target.value as 'format' | 'minify')} className={CONTROL}>
          <option value="format">Format / Prettify</option>
          <option value="minify">Minify (one line)</option>
        </select>
        <div className="ml-auto"><CopyBtn value={output} /></div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <textarea aria-label="SQL input" value={sql} onChange={(e) => setSql(e.target.value)} rows={9} className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal" />
        <textarea aria-label="Formatted SQL output" value={output} readOnly rows={9} className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-200 focus-visible:outline-none" />
      </div>
    </div>
  )
}
