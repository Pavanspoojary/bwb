import { extractPdfText, renderPdfToBlob } from './pdf'
import type { ImageTargetFormat } from './images'

export type DocumentInput = 'pdf' | 'txt' | 'md' | 'html' | 'rtf' | 'docx'
export type DocumentOutput = 'pdf' | 'txt' | 'md' | 'html' | 'json' | 'png' | 'jpeg' | 'webp'

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function stripRtf(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\'[0-9a-fA-F]{2}/g, '')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\r?\n{3,}/g, '\n\n')
    .trim()
}

async function extractDocxText(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer())
  const view = new DataView(buf.buffer)
  let offset = 0
  const decoder = new TextDecoder()

  while (offset + 30 < buf.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) break
    const method = view.getUint16(offset + 8, true)
    const compSize = view.getUint32(offset + 18, true)
    const nameLen = view.getUint16(offset + 26, true)
    const extraLen = view.getUint16(offset + 28, true)
    const nameStart = offset + 30
    const fileName = decoder.decode(buf.subarray(nameStart, nameStart + nameLen))
    const dataStart = nameStart + nameLen + extraLen
    const dataEnd = dataStart + compSize

    if (fileName === 'word/document.xml') {
      const compressed = buf.subarray(dataStart, dataEnd)
      let xmlText: string
      if (method === 0) {
        xmlText = decoder.decode(compressed)
      } else if (method === 8) {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
        xmlText = await new Response(stream).text()
      } else {
        throw new Error('Unsupported DOCX compression method.')
      }

      const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
      const paragraphs = Array.from(doc.getElementsByTagName('w:p'))
      return paragraphs
        .map((p) =>
          Array.from(p.getElementsByTagName('w:t'))
            .map((t) => t.textContent ?? '')
            .join('')
        )
        .filter((line) => line.length > 0)
        .join('\n\n')
    }

    offset = dataEnd
  }

  throw new Error('Could not find word/document.xml inside this DOCX archive.')
}

function markdownToHtml(md: string): string {
  const lines = md.split(/\r?\n/)
  const out: string[] = []
  let inList = false
  const inline = (text: string) =>
    escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      continue
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (h) {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`)
      continue
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`  <li>${inline(trimmed.slice(2))}</li>`)
      continue
    }
    if (inList) {
      out.push('</ul>')
      inList = false
    }
    out.push(`<p>${inline(trimmed)}</p>`)
  }
  if (inList) out.push('</ul>')
  return `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Converted Document</title></head>\n<body>\n${out.join('\n')}\n</body>\n</html>`
}

function buildSimplePdf(text: string): Blob {
  const clean = text.replace(/[^\x20-\x7E\n]/g, ' ')
  const wrapped: string[] = []
  for (const rawLine of clean.split(/\r?\n/)) {
    if (!rawLine.trim()) {
      wrapped.push('')
      continue
    }
    const words = rawLine.split(/\s+/)
    let line = ''
    for (const word of words) {
      if ((line + ' ' + word).trim().length > 84) {
        wrapped.push(line.trim())
        line = word
      } else {
        line = (line + ' ' + word).trim()
      }
    }
    if (line) wrapped.push(line)
  }

  const linesPerPage = 48
  const pages: string[][] = []
  for (let i = 0; i < wrapped.length; i += linesPerPage) {
    pages.push(wrapped.slice(i, i + linesPerPage))
  }
  if (pages.length === 0) pages.push([''])

  const escapePdf = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  const objects: string[] = []
  const pageIds: number[] = []

  // 1: Catalog, 2: Pages, 3: Font
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push('') // placeholder for 2 0 obj
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n')

  let nextId = 4
  for (const pageLines of pages) {
    const contentId = nextId++
    const pageId = nextId++
    pageIds.push(pageId)

    const ops = ['BT', '/F1 11 Tf', '54 740 Td', '14 TL']
    pageLines.forEach((l, idx) => {
      ops.push(idx === 0 ? `(${escapePdf(l)}) Tj` : `T* (${escapePdf(l)}) Tj`)
    })
    ops.push('ET')
    const stream = ops.join('\n')
    objects.push(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`)
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    )
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>\nendobj\n`

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }
  const xrefOffset = pdf.length
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`

  return new Blob([pdf], { type: 'application/pdf' })
}

export async function convertDocument(
  file: File,
  source: DocumentInput,
  target: DocumentOutput,
  quality: number,
  maxWidth?: number
): Promise<Blob> {
  if (source === 'pdf' && (target === 'png' || target === 'jpeg' || target === 'webp')) {
    return renderPdfToBlob(file, target as ImageTargetFormat, quality / 100, maxWidth)
  }

  let plainText = ''
  let mdText = ''
  let htmlText = ''

  if (source === 'pdf') {
    const pages = await extractPdfText(file)
    plainText = pages.join('\n\n')
    mdText = pages.map((p, i) => `## Page ${i + 1}\n\n${p}`).join('\n\n')
    htmlText = markdownToHtml(mdText)
  } else {
    const raw = source === 'docx' ? await extractDocxText(file) : await file.text()
    if (source === 'html') {
      htmlText = raw
      const doc = new DOMParser().parseFromString(raw, 'text/html')
      plainText = (doc.body.textContent ?? '').trim()
      mdText = plainText
    } else if (source === 'rtf') {
      plainText = stripRtf(raw)
      mdText = plainText
      htmlText = markdownToHtml(plainText)
    } else if (source === 'md') {
      mdText = raw
      plainText = raw.replace(/^#{1,6}\s+/gm, '').replace(/[*_`]/g, '')
      htmlText = markdownToHtml(raw)
    } else {
      plainText = raw
      mdText = raw
      htmlText = markdownToHtml(raw)
    }
  }

  switch (target) {
    case 'txt':
      return new Blob([plainText], { type: 'text/plain;charset=utf-8' })
    case 'md':
      return new Blob([mdText], { type: 'text/markdown;charset=utf-8' })
    case 'html':
      return new Blob([htmlText], { type: 'text/html;charset=utf-8' })
    case 'json':
      return new Blob(
        [JSON.stringify({ filename: file.name, lines: plainText.split(/\r?\n/) }, null, 2)],
        { type: 'application/json;charset=utf-8' }
      )
    case 'pdf':
      return buildSimplePdf(plainText)
    default:
      throw new Error(`Unsupported document conversion: ${source} to ${target}`)
  }
}
