import { useState } from 'react'
import { cleanLink, splitText, diffJson, csvTable, joinTables } from './logic'
import { Copy, Label, Run, action, columns, download, field, output, panel } from './ui'

export function LinkCleaner() {
  const [text, set] = useState('')
  let result
  try {
    result = cleanLink(text)
  } catch {
    /* Show guidance while typing. */
  }
  return (
    <div className={panel}>
      <Label title="Original URL">
        <input
          className={field}
          type="url"
          placeholder="https://example.com/?utm_source=news"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      </Label>
      {result ? (
        <>
          <p>
            {result.removed.length
              ? 'Remove ' + result.removed.join(', ')
              : 'No recognized tracking parameters.'}
          </p>
          <p className={output}>{result.url}</p>
          <Copy value={result.url} />
          <small>Changing signed URLs may invalidate them. Check the destination before sharing.</small>
        </>
      ) : (
        text && <p role="alert">Enter a complete HTTP or HTTPS link.</p>
      )}
    </div>
  )
}

export function Splitter() {
  const [text, set] = useState(''),
    [limit, size] = useState(280)
  const ok = Number.isInteger(limit) && limit > 0
  const parts = ok ? splitText(text, limit) : []
  const [page, show] = useState(0)
  return (
    <div className={panel}>
      <Label title="Characters per part">
        <input
          type="number"
          min={1}
          className={field}
          value={limit || ''}
          onChange={(e) => {
            size(+e.target.value)
            show(0)
          }}
        />
      </Label>
      <Label title="Source text">
        <textarea
          rows={6}
          maxLength={200000}
          className={field}
          value={text}
          onChange={(e) => {
            set(e.target.value)
            show(0)
          }}
        />
      </Label>
      {!ok && <p role="alert">Enter a positive whole number.</p>}
      {parts.length > 0 && (
        <>
          <button
            className={action}
            onClick={() =>
              download(
                new Blob([parts.map((part, i) => 'Part ' + (i + 1) + '\n' + part).join('\n\n')], {
                  type: 'text/plain',
                }),
                'parts.txt',
              )
            }
          >
            Download {parts.length} numbered parts
          </button>
          {parts.slice(page, page + 10).map((part, i) => (
            <div key={page + i} className="grid gap-2">
              <div className="flex items-center justify-between">
                Part {page + i + 1} · {Array.from(part).length} characters
                <Copy value={part} />
              </div>
              <pre className={output}>{part}</pre>
            </div>
          ))}
          <div className="flex justify-between">
            {page > 0 && <button onClick={() => show(page - 10)}>Previous</button>}
            {page + 10 < parts.length && <button onClick={() => show(page + 10)}>Next</button>}
          </div>
        </>
      )}
    </div>
  )
}

export function JsonCompare() {
  const [a, left] = useState(''),
    [b, right] = useState(''),
    [result, set] = useState('')
  return (
    <div className={panel}>
      <div className={columns}>
        {[a, b].map((s, i) => (
          <Label key={i} title={i ? 'Updated JSON' : 'Original JSON'}>
            <textarea
              className={field + ' font-mono'}
              maxLength={500000}
              placeholder={i ? '{"qty": 3}' : '{"qty": 2}'}
              rows={9}
              value={s}
              onChange={(e) => {
                ;(i ? right : left)(e.target.value)
                set('')
              }}
            />
          </Label>
        ))}
      </div>
      <Run label="Compare JSON" run={async () => set(diffJson(a, b).join('\n') || 'No differences')} />
      {result && (
        <>
          <pre className={output}>{result}</pre>
          <Copy value={result} />
        </>
      )}
    </div>
  )
}

function CsvSource({
  title,
  onSelect,
}: {
  title: string
  onSelect: (rows: string[][], key: number) => void
}) {
  const [rows, set] = useState<string[][]>([]),
    [error, warn] = useState(''),
    [busy, wait] = useState(false)
  return (
    <div className={panel}>
      <Label title={title}>
        <input
          className={field}
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            set([])
            onSelect([], 0)
            warn('')
            if (!file) return
            wait(true)
            try {
              if (file.size > 5000000) throw Error('Choose a CSV under 5 MB.')
              const data = csvTable(await file.text())
              set(data)
              onSelect(data, 0)
            } catch (err) {
              warn(String(err))
            } finally {
              wait(false)
            }
          }}
        />
      </Label>
      {error && <p role="alert">{error}</p>}
      {rows.length > 0 && (
        <Label title={title + ' key'}>
          <select className={field} onChange={(e) => onSelect(rows, +e.target.value)}>
            {rows[0].map((h, i) => (
              <option key={i} value={i}>
                {h}
              </option>
            ))}
          </select>
        </Label>
      )}
    </div>
  )
}
export function CsvJoin() {
  const [left, setLeft] = useState<string[][]>([]),
    [right, setRight] = useState<string[][]>([])
  const [a, keyA] = useState(0),
    [b, keyB] = useState(0)
  let result, error
  if (left.length && right.length)
    try {
      result = joinTables(left, right, a, b)
    } catch (e) {
      error = String(e)
    }
  return (
    <div className={panel}>
      <div className={columns}>
        <CsvSource
          title="First CSV"
          onSelect={(r, k) => {
            setLeft(r)
            keyA(k)
          }}
        />
        <CsvSource
          title="Second CSV"
          onSelect={(r, k) => {
            setRight(r)
            keyB(k)
          }}
        />
      </div>
      <small>
        Exact matches only. Use unique keys. Cells that look like spreadsheet formulas are prefixed with an
        apostrophe.
      </small>
      {error && (
        <p className="break-words" role="alert">
          {error}
        </p>
      )}
      {result && (
        <>
          <p>
            {result.count} matches · {left.length - 1 - result.count} unmatched on left ·{' '}
            {right.length - 1 - result.count} unmatched on right
          </p>
          <pre className={output}>{result.csv.slice(0, 800)}</pre>
          <button
            className={action}
            disabled={!result.count}
            onClick={() => download(new Blob([result.csv], { type: 'text/csv' }), 'joined.csv')}
          >
            Download joined CSV
          </button>
        </>
      )}
    </div>
  )
}

export function GridGenerator() {
  const [values, set] = useState([3, 2, 12])
  const [cols, rows, gap] = values
  const valid = values.every(
    (n, i) => Number.isInteger(n) && n >= (i === 2 ? 0 : 1) && n <= (i === 2 ? 32 : 8),
  )
  const css =
    '.grid {\n  display: grid;\n  grid-template-columns: repeat(' +
    cols +
    ', minmax(0, 1fr));\n  grid-template-rows: repeat(' +
    rows +
    ', 1fr);\n  gap: ' +
    gap +
    'px;\n}'
  return (
    <div className={panel}>
      <div className="grid grid-cols-3 gap-3">
        {['Columns', 'Rows', 'Gap (px)'].map((name, i) => (
          <Label key={i} title={name}>
            <input
              className={field}
              type="number"
              min={i === 2 ? 0 : 1}
              max={i === 2 ? 32 : 8}
              value={Number.isNaN(values[i]) ? '' : values[i]}
              onChange={(e) => set(values.map((n, j) => (i === j ? e.target.valueAsNumber : n)))}
            />
          </Label>
        ))}
      </div>
      {valid ? (
        <>
          <div className="overflow-x-auto">
            <div
              className="grid"
              style={{
                gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))',
                gridTemplateRows: 'repeat(' + rows + ', 1fr)',
                gap,
                minWidth: cols * 30 + (cols - 1) * gap,
              }}
            >
              {Array.from({ length: cols * rows }, (_, i) => (
                <div
                  key={i}
                  className="grid min-h-12 place-items-center rounded-lg border border-neutral-600 bg-neutral-800 text-brand-signal"
                >
                  {i + 1}
                </div>
              ))}
            </div>
          </div>
          <pre className={output}>{css}</pre>
          <Copy value={css} />
        </>
      ) : (
        <p role="alert">Choose 1–8 rows and columns and a 0–32 pixel gap.</p>
      )}
    </div>
  )
}
