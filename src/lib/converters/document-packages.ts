import { writeZip } from './zip.ts'

const encoder = new TextEncoder()
const XML = '<?xml version="1.0" encoding="UTF-8"?>'
const EPUB = 'application/epub+zip'

function escapeXml(text: string) {
  return text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function writeTextDocument(text: string, target: 'docx' | 'odt' | 'epub' | 'rtf', name: string) {
  if (target === 'rtf') {
    const body = text.replace(/\r\n?/g, '\n').replace(/[\\{}\t\n]|[^ -~]/g, (char) => {
      if (char === '\n') return '\\par\n'
      if (char === '\t') return '\\tab '
      if (char === '\\' || char === '{' || char === '}') return '\\' + char
      const unit = char.charCodeAt(0)
      return `\\u${unit > 32767 ? unit - 65536 : unit}?`
    })
    return new Blob([`{\\rtf1\\ansi\\uc1\n${body}}`], { type: 'application/rtf' })
  }

  const lines = text.split(/\r?\n/).map(escapeXml)
  const entries: [string, string][] = []
  let mime: string
  if (target === 'docx') {
    mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    entries.push(
      ['[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
      ['_rels/.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/document.xml', `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map((line) => `<w:p><w:r><w:t xml:space="preserve">${line}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`],
    )
  } else if (target === 'odt') {
    mime = 'application/vnd.oasis.opendocument.text'
    entries.push(
      ['mimetype', mime],
      ['META-INF/manifest.xml', `${XML}<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="${mime}" manifest:version="1.2"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>`],
      ['content.xml', `${XML}<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:text>${lines.map((line) => `<text:p>${line}</text:p>`).join('')}</office:text></office:body></office:document-content>`],
    )
  } else {
    mime = EPUB
    const title = escapeXml(name.replace(/\.[^.]+$/, '') || 'Converted document')
    const identifier = `urn:uuid:${crypto.randomUUID()}`
    const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
    const chapterHead = `${XML}<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en"><head><title>${title}</title></head><body>`
    entries.push(
      ['mimetype', mime],
      ['META-INF/container.xml', `${XML}<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`],
      ['EPUB/book.opf', `${XML}<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="book-id">${identifier}</dc:identifier><dc:title>${title}</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">${modified}</meta></metadata><manifest><item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="chapter"/></spine></package>`],
      ['EPUB/chapter.xhtml', `${chapterHead}${lines.map((line) => `<p>${line || '&#160;'}</p>`).join('')}</body></html>`],
      ['EPUB/nav.xhtml', `${chapterHead}<nav xmlns:epub="http://www.idpf.org/2007/ops" epub:type="toc"><h1>Contents</h1><ol><li><a href="chapter.xhtml">${title}</a></li></ol></nav></body></html>`],
    )
  }
  const zip = await writeZip(entries.map(([path, contents]) => ({ name: path, data: encoder.encode(contents), store: path === 'mimetype' })))
  return new Blob([zip], { type: mime })
}
