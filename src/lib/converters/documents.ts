import type { ImageTargetFormat } from './images.ts'
import { readZip } from './zip.ts'
import { writeTextDocument } from './document-packages.ts'
import { writePdfObjects } from './pdf-writer.ts'

export type DocumentInput =
  | 'pdf' | 'txt' | 'text' | 'md' | 'markdown' | 'html' | 'htm' | 'xhtml'
  | 'rtf' | 'docx' | 'odt' | 'epub' | 'fb2'
  | 'pptx' | 'pptm' | 'ppsx' | 'ppsm' | 'potx' | 'potm' | 'odp' | 'otp' | 'fodp'
export type DocumentOutput = 'pdf' | 'txt' | 'md' | 'html' | 'json' | 'png' | 'jpeg' | 'webp' | 'docx' | 'odt' | 'epub' | 'rtf'

const MARKUP_INPUTS = new Set<DocumentInput>(['html', 'htm', 'xhtml'])

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function stripRtf(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\'[0-9a-fA-F]{2}/g, (code) => new TextDecoder('windows-1252').decode(Uint8Array.of(Number.parseInt(code.slice(2), 16))))
    .replace(/\\u(-?\d+)\??/g, (_, value) => String.fromCharCode(Number(value) & 0xffff))
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\r?\n{3,}/g, '\n\n')
    .trim()
}

function xmlDocument(xml: string) {
  return new DOMParser().parseFromString(xml, 'application/xml')
}

function paragraphsOf(xml: string, paragraphTag: string, textTag?: string) {
  const doc = xmlDocument(xml)
  return Array.from(doc.getElementsByTagName(paragraphTag))
    .map((node) => textTag
      ? Array.from(node.getElementsByTagName(textTag)).map((text) => text.textContent ?? '').join('')
      : (node.textContent ?? '').trim())
    .filter((line) => line.trim().length > 0)
    .join('\n\n')
}

function htmlToText(markup: string) {
  const doc = new DOMParser().parseFromString(markup, 'text/html')
  doc.querySelectorAll('script,style,noscript').forEach((node) => node.remove())
  doc.querySelectorAll('p,div,br,li,h1,h2,h3,h4,h5,h6,tr').forEach((node) => node.append('\n'))
  // Fragments may parse into an empty body outside a full browser.
  const text = doc.body?.textContent || doc.documentElement?.textContent || ''
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

async function extractDocxText(file: File): Promise<string> {
  const entries = await readZip(await file.arrayBuffer())
  const decoder = new TextDecoder()
  const document = entries.find((entry) => entry.name === 'word/document.xml')
  if (!document) throw new Error('Could not find word/document.xml inside this DOCX archive.')
  return paragraphsOf(decoder.decode(document.data), 'w:p', 'w:t')
}

async function extractOdtText(file: File): Promise<string> {
  const entries = await readZip(await file.arrayBuffer())
  const content = entries.find((entry) => entry.name === 'content.xml')
  if (!content) throw new Error('Could not find content.xml inside this ODT file.')
  return paragraphsOf(new TextDecoder().decode(content.data), 'text:p')
}

async function extractPptxText(file: File): Promise<string> {
  const entries = await readZip(await file.arrayBuffer())
  const decoder = new TextDecoder()
  const slides = entries
    .filter((entry) => /^ppt\/slides\/slide\d+\.xml$/.test(entry.name))
    .sort((a, b) => Number(a.name.match(/\d+/)?.[0]) - Number(b.name.match(/\d+/)?.[0]))

  if (!slides.length) throw new Error('No readable slides were found inside this PPTX file.')
  const extracted = slides.map((entry, index) => {
    const doc = xmlDocument(decoder.decode(entry.data))
    const paragraphs = Array.from(doc.getElementsByTagName('a:p'))
      .map((node) => Array.from(node.getElementsByTagName('a:t')).map((text) => text.textContent ?? '').join(''))
      .map((text) => text.trim())
      .filter(Boolean)
    return { index, text: paragraphs.join('\n') }
  }).filter((slide) => slide.text)
  if (!extracted.length) throw new Error('No readable text was found in this PPTX file.')
  return extracted.map((slide) => `Slide ${slide.index + 1}\n\n${slide.text}`).join('\n\n')
}

async function extractOdpText(file: File, source: string): Promise<string> {
  const markup = source === 'fodp' ? await file.text() : await (async () => {
    const entries = await readZip(await file.arrayBuffer())
    const content = entries.find((entry) => entry.name === 'content.xml')
    if (!content) throw new Error('Could not find content.xml inside this ODP file.')
    return new TextDecoder().decode(content.data)
  })()

  const doc = xmlDocument(markup)
  const pages = Array.from(doc.getElementsByTagName('draw:page'))
  const slides = pages.map((page, index) => ({
    index,
    text: Array.from(page.getElementsByTagName('text:p'))
      .map((node) => (node.textContent ?? '').trim())
      .filter(Boolean)
      .join('\n'),
  })).filter((slide) => slide.text)
  if (!slides.length) throw new Error('No readable slides were found inside this presentation.')
  return slides.map((slide) => `Slide ${slide.index + 1}\n\n${slide.text}`).join('\n\n')
}

function dirname(path: string) {
  const slash = path.lastIndexOf('/')
  return slash < 0 ? '' : path.slice(0, slash + 1)
}

async function extractEpubText(file: File): Promise<string> {
  const entries = await readZip(await file.arrayBuffer())
  const byName = new Map(entries.map((entry) => [entry.name, entry]))
  const decoder = new TextDecoder()

  const container = byName.get('META-INF/container.xml')
  let opfPath = ''
  if (container) {
    const doc = xmlDocument(decoder.decode(container.data))
    opfPath = doc.getElementsByTagName('rootfile')[0]?.getAttribute('full-path') ?? ''
  }
  const opf = opfPath ? byName.get(opfPath) : entries.find((entry) => entry.name.endsWith('.opf'))

  if (opf) {
    const doc = xmlDocument(decoder.decode(opf.data))
    const manifest = new Map<string, string>()
    for (const item of Array.from(doc.getElementsByTagName('item'))) {
      const id = item.getAttribute('id')
      const href = item.getAttribute('href')
      if (id && href) manifest.set(id, dirname(opf.name) + decodeURIComponent(href))
    }
    const spine = Array.from(doc.getElementsByTagName('itemref'))
      .map((item) => manifest.get(item.getAttribute('idref') ?? ''))
      .filter((path): path is string => Boolean(path))
    const chapters = spine.map((path) => byName.get(path)).filter((entry) => entry !== undefined)
    if (chapters.length) {
      return chapters.map((entry) => htmlToText(decoder.decode(entry.data))).filter(Boolean).join('\n\n')
    }
  }

  const markup = entries.filter((entry) => /\.x?html?$/i.test(entry.name))
  if (!markup.length) throw new Error('No readable chapters were found inside this EPUB.')
  return markup.map((entry) => htmlToText(decoder.decode(entry.data))).filter(Boolean).join('\n\n')
}

function extractFb2Text(markup: string) {
  const doc = xmlDocument(markup)
  const title = Array.from(doc.getElementsByTagName('book-title'))[0]?.textContent?.trim()
  const body = Array.from(doc.getElementsByTagName('p'))
    .map((node) => (node.textContent ?? '').trim())
    .filter(Boolean)
    .join('\n\n')
  return [title, body].filter(Boolean).join('\n\n')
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

export function buildSimplePdf(text: string): Blob {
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
    objects.push(`${contentId} 0 obj\n<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream\nendobj\n`)
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    )
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>\nendobj\n`

  return writePdfObjects(objects)
}

export async function convertDocument(
  file: File,
  source: DocumentInput,
  target: DocumentOutput,
  quality: number,
  maxWidth?: number
): Promise<Blob> {
  if (source === 'pdf' && (target === 'png' || target === 'jpeg' || target === 'webp')) {
    const { renderPdfToBlob } = await import('./pdf.ts')
    return renderPdfToBlob(file, target as ImageTargetFormat, quality / 100, maxWidth)
  }

  let plainText = ''
  let mdText = ''
  let htmlText = ''

  if (source === 'pdf') {
    const { extractPdfText } = await import('./pdf.ts')
    const pages = await extractPdfText(file)
    plainText = pages.join('\n\n')
    mdText = pages.map((p, i) => `## Page ${i + 1}\n\n${p}`).join('\n\n')
    htmlText = markdownToHtml(mdText)
  } else {
    const raw = source === 'docx' ? await extractDocxText(file)
      : source === 'odt' ? await extractOdtText(file)
      : source === 'epub' ? await extractEpubText(file)
      : source === 'pptx' || source === 'pptm' || source === 'ppsx' || source === 'ppsm' || source === 'potx' || source === 'potm'
        ? await extractPptxText(file)
      : source === 'odp' || source === 'otp' || source === 'fodp' ? await extractOdpText(file, source)
      : await file.text()
    if (source === 'epub') {
      plainText = raw
      mdText = raw
      htmlText = markdownToHtml(raw)
    } else if (source.startsWith('ppt') || source === 'odp' || source === 'otp' || source === 'fodp') {
      plainText = raw
      mdText = raw
      htmlText = markdownToHtml(raw)
    } else if (source === 'fb2') {
      plainText = extractFb2Text(raw)
      mdText = plainText
      htmlText = markdownToHtml(plainText)
    } else if (MARKUP_INPUTS.has(source)) {
      htmlText = raw
      plainText = htmlToText(raw)
      mdText = plainText
    } else if (source === 'rtf') {
      plainText = stripRtf(raw)
      mdText = plainText
      htmlText = markdownToHtml(plainText)
    } else if (source === 'md' || source === 'markdown') {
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
    case 'docx':
    case 'odt':
    case 'epub':
    case 'rtf':
      if (!plainText.trim()) throw new Error('This file has no extractable text.')
      return writeTextDocument(plainText, target, file.name)
    default:
      throw new Error(`Unsupported document conversion: ${source} to ${target}`)
  }
}
