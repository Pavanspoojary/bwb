import { useEffect, useState } from 'react'
import { writeZip } from '../../lib/converters/zip'
import { Link } from '../../lib/seo/router'
import { action, columns, download, field, Label, panel, Run, useUrl } from './ui'

function surface(w: number, h: number, white = true) {
  if (!w || !h || w * h > 16000000 || Math.max(w, h) > 16000)
    throw Error('Use a smaller image or fewer photos.')
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable.')
  if (white) {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, w, h)
  }
  return ctx
}
function encode(ctx: CanvasRenderingContext2D, type = 'image/png') {
  return new Promise<Blob>((resolve, reject) =>
    ctx.canvas.toBlob(
      (b) => (b?.type === type ? resolve(b) : reject(Error('Browser cannot encode ' + type))),
      type,
      0.94,
    ),
  )
}
async function image(file: File) {
  if (file.size > 30000000) throw Error('Choose an image under 30 MB.')
  try {
    return await createImageBitmap(file)
  } catch {
    throw Error('Cannot decode ' + file.name + '. Try a JPG or PNG.')
  }
}
const accept = 'image/jpeg,image/png,image/webp'
export function MultiExport() {
  const [file, set] = useState<File>()
  return (
    <div className={panel}>
      <Label title="Source image">
        <input type="file" className={field} accept={accept} onChange={(e) => set(e.target.files?.[0])} />
      </Label>
      <small>Transparent areas become white in the JPG. PNG and WebP keep transparency.</small>
      <Run
        disabled={!file}
        label="Download three formats (.zip)"
        run={async () => {
          if (!file) return
          const bitmap = await image(file)
          try {
            const entries = []
            for (const ext of ['png', 'webp', 'jpg']) {
              const ctx = surface(bitmap.width, bitmap.height, ext === 'jpg')
              ctx.drawImage(bitmap, 0, 0)
              const blob = await encode(ctx, ext === 'jpg' ? 'image/jpeg' : 'image/' + ext)
              entries.push({ name: 'image.' + ext, data: new Uint8Array(await blob.arrayBuffer()) })
              ctx.canvas.width = 0
            }
            download(await writeZip(entries), 'formats.zip')
          } finally {
            bitmap.close()
          }
        }}
      />
      <Link className="underline" to="/converter/">
        All file conversions
      </Link>
    </div>
  )
}

export function ContactSheet() {
  const [files, set] = useState<File[]>([]),
    [cols, change] = useState(3),
    [sheet, show] = useState<Blob>()
  const url = useUrl(sheet)
  return (
    <div className={panel}>
      <div className={columns}>
        <Label title="Photos (up to 36)">
          <input
            type="file"
            className={field}
            accept={accept}
            multiple
            onChange={(e) => {
              set(Array.from(e.target.files || []))
              show(undefined)
            }}
          />
        </Label>
        <Label title="Columns">
          <select
            className={field}
            value={cols}
            onChange={(e) => {
              change(+e.target.value)
              show(undefined)
            }}
          >
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </Label>
      </div>
      <Run
        label="Create contact sheet"
        disabled={!files.length}
        run={async () => {
          if (files.length > 36) throw Error('Select up to 36 photos.')
          const ctx = surface(600 * cols, 480 * Math.ceil(files.length / cols))
          ctx.font = '26px sans-serif'
          ctx.fillStyle = '#151515'
          ctx.textAlign = 'center'
          for (const [i, file] of files.entries()) {
            const bitmap = await image(file)
            const scale = Math.min(560 / bitmap.width, 390 / bitmap.height)
            const w = bitmap.width * scale,
              h = bitmap.height * scale,
              x = (i % cols) * 600 + 300,
              y = Math.floor(i / cols) * 480
            ctx.drawImage(bitmap, x - w / 2, y + 215 - h / 2, w, h)
            bitmap.close()
            ctx.fillText(file.name, x, y + 451, 545)
          }
          show(await encode(ctx))
        }}
      />
      {sheet && url && (
        <>
          <img alt="Labeled contact sheet preview" className="max-h-96 w-full object-contain" src={url} />
          <a className={action} href={url} download="contact-sheet.png">
            Download PNG
          </a>
        </>
      )}
    </div>
  )
}

// Estimate paper brightness on a small background layer to lift shadows without whitening ink.
function cleanScan(bitmap: ImageBitmap, degrees: number, strength: number, max: number) {
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = bitmap.width * scale,
    h = bitmap.height * scale,
    angle = (degrees * Math.PI) / 180
  const c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle))
  const ctx = surface(Math.ceil(w * c + h * s), Math.ceil(w * s + h * c))
  const { width, height } = ctx.canvas
  ctx.translate(width / 2, height / 2)
  ctx.rotate(angle)
  ctx.drawImage(bitmap, -w / 2, -h / 2, w, h)
  if (strength) {
    const bg = surface(32, 32)
    bg.drawImage(ctx.canvas, 0, 0, 32, 32)
    const paper = bg.getImageData(0, 0, 32, 32).data
    const pixels = ctx.getImageData(0, 0, width, height)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        const u = (x * 31) / width,
          v = (y * 31) / height,
          a = u % 1,
          b = v % 1,
          j = 4 * (Math.floor(v) * 32 + Math.floor(u))
        for (let k = 0; k < 3; k++) {
          const top = paper[j + k] * (1 - a) + paper[j + k + 4] * a
          const bottom = paper[j + k + 128] * (1 - a) + paper[j + k + 132] * a
          pixels.data[i + k] *= 1 + (strength / 100) * (255 / Math.max(105, top * (1 - b) + bottom * b) - 1)
        }
      }
    ctx.putImageData(pixels, 0, 0)
  }
  return ctx
}
export function ScanCleanup() {
  const [file, set] = useState<File>(),
    [angle, rotate] = useState(0),
    [strength, adjust] = useState(75)
  const [preview, show] = useState<Blob>(),
    [error, warn] = useState('')
  const url = useUrl(preview)
  useEffect(() => {
    let current = true
    show(undefined)
    warn('')
    if (!file) return
    const timer = setTimeout(async () => {
      try {
        const bitmap = await image(file)
        try {
          if (current) {
            const result = await encode(cleanScan(bitmap, angle, strength, 740), 'image/jpeg')
            if (current) show(result)
          }
        } finally {
          bitmap.close()
        }
      } catch (e) {
        if (current) warn(String(e))
      }
    }, 100)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [file, angle, strength])
  return (
    <div className={panel}>
      <Label title="Document photo">
        <input className={field} type="file" accept={accept} onChange={(e) => set(e.target.files?.[0])} />
      </Label>
      <div className={columns}>
        <Label title={'Straighten ' + angle + '°'}>
          <input
            type="range"
            min="-15"
            max="15"
            step=".1"
            value={angle}
            onChange={(e) => rotate(+e.target.value)}
          />
        </Label>
        <Label title={'Shadow correction ' + strength + '%'}>
          <input type="range" value={strength} onChange={(e) => adjust(+e.target.value)} />
        </Label>
      </div>
      {error && <p role="alert">{error}</p>}
      {preview && url && <img alt="Corrected scan" className="max-h-96 w-full object-contain" src={url} />}
      <Run
        label="Download cleaned PDF"
        disabled={!preview}
        run={async () => {
          if (!file) return
          const bitmap = await image(file)
          try {
            const { PDFDocument } = await import('pdf-lib')
            const pdf = await PDFDocument.create()
            const jpg = await encode(cleanScan(bitmap, angle, strength, 2500), 'image/jpeg')
            const picture = await pdf.embedJpg(await jpg.arrayBuffer())
            const dims = picture.scaleToFit(595, 842)
            pdf.addPage([dims.width, dims.height]).drawImage(picture, dims)
            download(new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }), 'scan.pdf')
          } finally {
            bitmap.close()
          }
        }}
      />
      <Link to="/pdf-tools/sign-pdf/" className="underline">
        Sign a PDF
      </Link>
    </div>
  )
}
