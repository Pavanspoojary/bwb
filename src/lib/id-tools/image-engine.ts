export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not decode image file.'))
    }
    img.src = url
  })
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error(`Failed to encode ${mime}.`))
      },
      mime,
      quality
    )
  })
}

export async function compressCanvasToTargetKb(
  sourceCanvas: HTMLCanvasElement,
  targetKb: number,
  mime: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<{ blob: Blob; quality: number; width: number; height: number }> {
  const maxBytes = Math.max(2, targetKb) * 1024
  let workCanvas = sourceCanvas
  let scale = 1

  for (let pass = 0; pass < 5; pass++) {
    if (scale < 1) {
      const scaled = document.createElement('canvas')
      scaled.width = Math.max(32, Math.round(sourceCanvas.width * scale))
      scaled.height = Math.max(32, Math.round(sourceCanvas.height * scale))
      const ctx = scaled.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D unavailable.')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, scaled.width, scaled.height)
      ctx.drawImage(sourceCanvas, 0, 0, scaled.width, scaled.height)
      workCanvas = scaled
    }

    // Binary search quality between 0.12 and 0.96
    let lo = 0.12
    let hi = 0.96
    let bestBlob: Blob | null = null
    let bestQ = 0.12

    for (let step = 0; step < 7; step++) {
      const mid = (lo + hi) / 2
      const blob = await canvasToBlob(workCanvas, mime, mid)
      if (blob.size <= maxBytes) {
        bestBlob = blob
        bestQ = mid
        lo = mid
      } else {
        hi = mid
      }
    }

    if (bestBlob) {
      return {
        blob: bestBlob,
        quality: Math.round(bestQ * 100),
        width: workCanvas.width,
        height: workCanvas.height,
      }
    }

    scale *= 0.75
  }

  const fallback = await canvasToBlob(workCanvas, mime, 0.1)
  return {
    blob: fallback,
    quality: 10,
    width: workCanvas.width,
    height: workCanvas.height,
  }
}

export interface JpegPdfPage {
  jpegBytes: Uint8Array
  widthPx: number
  heightPx: number
  pageWidthPt: number
  pageHeightPt: number
}

/**
 * Builds a valid PDF 1.4 document embedding DCTDecode (JPEG) image streams.
 * Used by both the PDF target-size compressor and the print-sheet PDF exporter.
 */
export function buildJpegPdf(pages: JpegPdfPage[]): Blob {
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  let offset = 0

  const pushStr = (s: string) => {
    const bytes = enc.encode(s)
    chunks.push(bytes)
    offset += bytes.length
  }
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b)
    offset += b.length
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')

  const offsets: number[] = [0] // index 0 unused
  const pageIds: number[] = []
  // 1 = Catalog, 2 = Pages
  const pageEntries: { pageId: number; contentId: number; imgId: number; page: JpegPdfPage }[] = []
  let nextId = 3
  for (const page of pages) {
    const imgId = nextId++
    const contentId = nextId++
    const pageId = nextId++
    pageIds.push(pageId)
    pageEntries.push({ pageId, contentId, imgId, page })
  }

  // Object 1: Catalog
  offsets[1] = offset
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  // Object 2: Pages
  offsets[2] = offset
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>\nendobj\n`)

  for (const entry of pageEntries) {
    const { pageId, contentId, imgId, page } = entry
    const wPt = page.pageWidthPt.toFixed(2)
    const hPt = page.pageHeightPt.toFixed(2)

    offsets[imgId] = offset
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    )
    pushBytes(page.jpegBytes)
    pushStr('\nendstream\nendobj\n')

    const contentStream = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`
    offsets[contentId] = offset
    pushStr(`${contentId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`)

    offsets[pageId] = offset
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    )
  }

  const xrefOffset = offset
  pushStr(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`)

  const total = chunks.reduce((acc, c) => acc + c.length, 0)
  const merged = new Uint8Array(total)
  let pos = 0
  for (const c of chunks) {
    merged.set(c, pos)
    pos += c.length
  }
  return new Blob([merged], { type: 'application/pdf' })
}
