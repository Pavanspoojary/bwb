import { useState } from 'react'
import { Link } from '../../lib/seo/router'
import { columns, download, field, Label, panel, Run, secondary } from './ui'

function Requirement({
  name,
  limit,
  href,
  pdf = false,
}: {
  name: string
  limit: number
  href: string
  pdf?: boolean
}) {
  const [min, lower] = useState(0),
    [max, upper] = useState(limit),
    [format, select] = useState(pdf ? 'PDF' : 'JPG')
  const [file, set] = useState<File>(),
    [actual, check] = useState(''),
    [busy, wait] = useState(false)
  const valid = min >= 0 && max > 0 && min <= max
  const pass = file && valid && file.size >= min * 1024 && file.size <= max * 1024 && format === actual
  return (
    <fieldset className="min-w-0 space-y-3 border-t border-neutral-800 pt-3">
      <legend className="font-semibold">{name}</legend>
      <div className="grid grid-cols-3 gap-2">
        <Label title="Min KB">
          <input
            className={field}
            type="number"
            min={0}
            value={min}
            onChange={(e) => lower(+e.target.value)}
          />
        </Label>
        <Label title="Max KB">
          <input
            className={field}
            type="number"
            min={1}
            value={max}
            onChange={(e) => upper(+e.target.value)}
          />
        </Label>
        <Label title="Format">
          <select className={field} value={format} onChange={(e) => select(e.target.value)}>
            {(pdf ? ['PDF'] : ['JPG', 'PNG', 'WebP']).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Label>
      </div>
      <input
        aria-label={name}
        type="file"
        className={field}
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          set(f)
          check('')
          if (!f) return
          wait(true)
          try {
            const bytes = new Uint8Array(await f.slice(0, 12).arrayBuffer())
            const header = String.fromCharCode(...bytes)
            const type = header.startsWith('%PDF-')
              ? 'PDF'
              : header.startsWith('\xff\xd8\xff')
                ? 'JPG'
                : header.startsWith('\x89PNG\r\n\x1a\n')
                  ? 'PNG'
                  : header.startsWith('RIFF') && header.slice(8) === 'WEBP'
                    ? 'WebP'
                    : 'Unknown'
            check(type)
          } catch {
            check('Unreadable')
          } finally {
            wait(false)
          }
        }}
      />
      {!valid && <p role="alert">Check the minimum and maximum sizes.</p>}
      {file && !busy && (
        <div role="status" className="flex flex-wrap justify-between gap-2">
          <span>
            {pass ? 'Pass' : 'Check file'} · {actual} · {(file.size / 1024).toFixed(2)} KB
            {file.size < min * 1024 ? ' · Too small' : file.size > max * 1024 ? ' · Too large' : ''}
            {format !== actual ? ' · Wrong format' : ''}
          </span>
          {!pass && (
            <a className="underline" href={href} target="_blank" rel="noopener noreferrer">
              Adjust {name.toLowerCase()} ↗
            </a>
          )}
        </div>
      )}
    </fieldset>
  )
}
export function Checklist() {
  const [version, reset] = useState(0)
  return (
    <div className={panel} key={version}>
      <p>
        Replace these example limits with the rules from your form. Checks file headers and size only (1 KB =
        1,024 bytes). Portal acceptance may also depend on dimensions and content.
      </p>
      <Requirement name="Photo" limit={50} href="/id-tools/image-compressor/" />
      <Requirement name="Signature" limit={20} href="/id-tools/signature-resizer/" />
      <Requirement name="Document" pdf limit={200} href="/id-tools/pdf-compressor/" />
      <button className={secondary} onClick={() => reset(version + 1)}>
        Clear files and reset
      </button>
    </div>
  )
}

export function Quotation() {
  const [sender, from] = useState(''),
    [client, to] = useState(''),
    [expiry, date] = useState(''),
    [currency, change] = useState('INR')
  const empty = { description: '', quantity: '1', price: '' }
  const [items, set] = useState([empty])
  const cents = items.map((i) => Math.round(Number(i.price) * 100) * Number(i.quantity))
  const total = cents.reduce((a, b) => a + b, 0)
  const money = (n: number) => currency + ' ' + (n / 100).toFixed(2)
  async function generate() {
    if (!sender.trim() || !client.trim() || !expiry)
      throw Error('Enter your business, client and valid until date.')
    if (
      items.some(
        (i) =>
          !i.description.trim() ||
          !/^\d{1,5}$/.test(i.quantity) ||
          +i.quantity < 1 ||
          !/^\d{1,8}(\.\d{1,2})?$/.test(i.price),
      ) ||
      !Number.isSafeInteger(total)
    )
      throw Error(
        'Use a description, a positive whole quantity (up to 99,999) and a nonnegative price with up to 8 digits and 2 decimals.',
      )
    const { PDFDocument } = await import('pdf-lib')
    const canvas = document.createElement('canvas')
    canvas.width = 1654
    canvas.height = 2339
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 1654, 2339)
    ctx.fillStyle = '#161616'
    function write(text: string, x: number, y: number, width: number, size = 34, right = false) {
      ctx.font = size + 'px sans-serif'
      ctx.textAlign = right ? 'right' : 'left'
      ctx.fillText(text, x, y, width)
    }
    write('QUOTATION', 100, 180, 900, 72)
    write('Valid until ' + expiry, 1554, 180, 600, 34, true)
    write('From  ' + sender, 100, 300, 1454, 44)
    write('For  ' + client, 100, 380, 1454, 44)
    function line(y: number) {
      ctx.fillRect(100, y, 1454, 2)
    }
    function row(y: number, label: string, q: string, p: string, sum: string) {
      write(label, 100, y, 620)
      write(q, 880, y, 130, 32, true)
      write(p, 1210, y, 300, 32, true)
      write(sum, 1554, y, 325, 32, true)
    }
    row(550, 'Item', 'Qty', 'Rate', 'Amount')
    line(585)
    items.forEach((v, i) =>
      row(670 + i * 108, v.description, v.quantity, money(Math.round(+v.price * 100)), money(cents[i])),
    )
    line(670 + items.length * 108)
    write('Total   ' + money(total), 1554, 770 + items.length * 108, 1454, 50, true)
    const pdf = await PDFDocument.create()
    const image = await pdf.embedPng(canvas.toDataURL())
    pdf.addPage([595, 842]).drawImage(image, { width: 595, height: 842 })
    download(new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }), 'quotation.pdf')
  }
  return (
    <div className={panel}>
      <div className={columns}>
        <Label title="Business">
          <input className={field} maxLength={65} value={sender} onChange={(e) => from(e.target.value)} />
        </Label>
        <Label title="Client">
          <input className={field} maxLength={65} value={client} onChange={(e) => to(e.target.value)} />
        </Label>
        <Label title="Valid until">
          <input className={field} type="date" value={expiry} onChange={(e) => date(e.target.value)} />
        </Label>
        <Label title="Currency">
          <select className={field} value={currency} onChange={(e) => change(e.target.value)}>
            {['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'AED'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Label>
      </div>
      {items.map((item, i) => (
        <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]" key={i}>
          {(['description', 'quantity', 'price'] as const).map((k, j) => (
            <Label key={k} title={['Item', 'Qty', 'Rate'][j]}>
              <input
                className={field}
                maxLength={j ? 11 : 42}
                inputMode={j ? 'decimal' : 'text'}
                value={item[k]}
                onChange={(e) => set(items.map((v, n) => (n === i ? { ...v, [k]: e.target.value } : v)))}
              />
            </Label>
          ))}
          <button
            className={secondary}
            disabled={items.length === 1}
            onClick={() => set(items.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className={secondary} disabled={items.length >= 12} onClick={() => set([...items, empty])}>
          Add item
        </button>
        <strong>Total {Number.isSafeInteger(total) ? money(total) : '—'}</strong>
      </div>
      <Run label="Download quotation PDF" run={generate} />
      <Link className="underline" to="/tools/invoice-generator/">
        Create an invoice
      </Link>
    </div>
  )
}
