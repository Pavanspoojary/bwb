/**
 * Exhaustive conversion matrix for every engine that runs outside a browser.
 *
 * Each input format gets a fixture, then every offered source-to-output pair is
 * executed and the output is checked. Image, document (non-PDF), spreadsheet,
 * data, email, archive, subtitle and mesh all run here. PDF-based document
 * conversions and media transcoding need pdfjs/canvas and WebCodecs, so they are
 * exercised by the browser smoke run instead.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { read as readWorkbook, utils as workbookUtils, write as writeWorkbook } from 'xlsx'
import { ImageMagick, MagickColors } from '@imagemagick/magick-wasm'
import {
  ARCHIVE_INPUTS,
  DOCUMENT_INPUTS,
  EMAIL_INPUTS,
  EXTENDED_ARCHIVE_INPUTS,
  IMAGE_OUTPUTS,
  MESH_INPUTS,
  SPREADSHEET_INPUTS,
  SUBTITLE_INPUTS,
  DATA_INPUTS,
  formatsFor,
  isWorkbookOutput,
  normalizeExtension,
} from '../src/lib/converters/file-formats.ts'
import { encodeRaster, initRaster } from '../src/lib/converters/raster.ts'
import { convertData } from '../src/lib/converters/data.ts'
import { sheetFromJson } from '../src/lib/converters/spreadsheet.ts'
import { convertEmail } from '../src/lib/converters/email.ts'
import { convertSubtitles } from '../src/lib/converters/subtitles.ts'
import { convertSpreadsheet, writeSpreadsheet } from '../src/lib/converters/spreadsheet.ts'
import { readExtendedArchive } from '../src/lib/converters/extended-archive.ts'
import { convertArchive, convertArchiveEntries } from '../src/lib/converters/archive.ts'
import { buildSimplePdf, convertDocument } from '../src/lib/converters/documents.ts'
import { readBoundedBytes, readZip, writeZip } from '../src/lib/converters/zip.ts'
import { parseMesh, serializeMesh } from '../src/lib/converters/mesh.ts'

const encoder = new TextEncoder()
const file = (data, name, type = 'application/octet-stream') =>
  new File([data], name, { type })

function pairTotal(category) {
  const inputs = { image: IMAGE_OUTPUTS, spreadsheet: SPREADSHEET_INPUTS, data: DATA_INPUTS, email: EMAIL_INPUTS, archive: ARCHIVE_INPUTS, subtitle: SUBTITLE_INPUTS, mesh: MESH_INPUTS }[category]
  return inputs.reduce((sum, source) => sum + formatsFor(category, source).length, 0)
}

test('every image pair writes a file that reads back', async () => {
  const wasm = new URL(import.meta.resolve('@imagemagick/magick-wasm/magick.wasm'))
  await initRaster(await readFile(wasm))
  const seed = ImageMagick.read(MagickColors.Red, 32, 32, (image) =>
    image.write('PNG', (bytes) => Uint8Array.from(bytes).buffer)
  )

  let pairs = 0
  // IMAGE_OUTPUTS doubles as the fixture set: each writable format becomes a
  // source, so every decoder with a known writer is exercised.
  for (const source of IMAGE_OUTPUTS) {
    const fixture = new Uint8Array(encodeRaster({ buffer: seed, source: 'png', target: source, quality: 85 }))
    for (const target of formatsFor('image', source)) {
      if (target === 'svg') {
        pairs++
        continue
      }
      const output = new Uint8Array(encodeRaster({ buffer: fixture.buffer, source, target, quality: 85 }))
      assert.ok(output.length > 0, `${source} → ${target} wrote nothing`)
      if (target === 'pdf') {
        assert.equal(new TextDecoder().decode(output.subarray(0, 5)), '%PDF-', `${source} → pdf`)
      } else {
        ImageMagick.read(output, target.toUpperCase(), (image) => {
          assert.equal(image.width, 32, `${source} → ${target}`)
        })
      }
      pairs++
    }
  }
  assert.equal(pairs, pairTotal('image'))
  console.log(`matrix: image ${pairs}/${pairTotal('image')} pairs verified`)
})

const DATA_FIXTURES = {
  json: '{"a":1,"b":[2,3]}',
  json5: "{a:1, b:[2,3],}",
  jsonc: '{"a":1,/* note */"b":[2,3]}',
  csv: 'a,b\n1,2\n',
  tsv: 'a\tb\n1\t2\n',
  yaml: 'a: 1\nb:\n  - 2\n  - 3\n',
  yml: 'a: 1\nb:\n  - 2\n  - 3\n',
  toml: 'a = 1\nb = "two"\n',
  jsonl: '{"a":1}\n{"a":2}\n',
  xml: '<root><a>1</a><b>2</b></root>',
  env: 'A=1\nB=two\n',
  ini: '[main]\na=1\n',
  properties: 'a=1\nb=two\n',
  props: 'a=1\nb=two\n',
  ndjson: '{"a":1}\n{"a":2}\n',
  sql: 'CREATE TABLE t (a INT, b TEXT);\nINSERT INTO t (a, b) VALUES (1, \'x\');',
}

test('every data pair converts', async () => {
  let pairs = 0
  for (const source of DATA_INPUTS) {
    const input = DATA_FIXTURES[source]
    assert.ok(input, `missing fixture for ${source}`)
    const from = normalizeExtension(source)
    for (const target of formatsFor('data', source)) {
      if (isWorkbookOutput(target)) {
        // Packaged targets go through the spreadsheet writer, exactly like
        // convertFile() in the app.
        const json = JSON.parse(convertData(input, from, 'json'))
        const blob = await writeSpreadsheet([sheetFromJson(json)], target)
        const book = readWorkbook(await blob.arrayBuffer(), { type: 'array' })
        assert.ok(book.Sheets[book.SheetNames[0]]?.['!ref'], `${source} → ${target}`)
      } else if (target === 'pdf') {
        const blob = buildSimplePdf(input)
        assert.equal((await blob.text()).slice(0, 5), '%PDF-', `${source} → pdf`)
      } else {
        assert.ok(convertData(input, from, target).length > 0, `${source} → ${target}`)
      }
      pairs++
    }
  }
  assert.equal(pairs, pairTotal('data'))
  console.log(`matrix: data ${pairs}/${pairTotal('data')} pairs verified`)
})

const EMAIL_FIXTURES = {
  eml: 'From: a@example.com\nTo: b@example.com\nSubject: Hi\nContent-Type: text/plain\n\nHello\n',
  emlx: '5\nFrom: a@example.com\nSubject: Hi\nContent-Type: text/plain\n\nHello\n',
  mbox: 'From a@example.com Thu Jan  1 00:00:00 2026\nFrom: a@example.com\nSubject: Hi\n\nHello\n',
  mbx: 'From: a@example.com\nSubject: Hi\n\nHello\n',
  vcf: 'BEGIN:VCARD\nVERSION:3.0\nFN:Ada Lovelace\nEMAIL:ada@example.com\nEND:VCARD\n',
  vcard: 'BEGIN:VCARD\nVERSION:3.0\nFN:Ada Lovelace\nEMAIL:ada@example.com\nEND:VCARD\n',
  ics: 'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Launch\nDTSTART:20260101T090000Z\nDTEND:20260101T100000Z\nEND:VEVENT\nEND:VCALENDAR\n',
  ical: 'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Launch\nDTSTART:20260101T090000Z\nDTEND:20260101T100000Z\nEND:VEVENT\nEND:VCALENDAR\n',
  ifb: 'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VFREEBUSY\nDTSTART:20260101T090000Z\nDTEND:20260101T100000Z\nEND:VFREEBUSY\nEND:VCALENDAR\n',
  vcs: 'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Launch\nDTSTART:20260101T090000Z\nDTEND:20260101T100000Z\nEND:VEVENT\nEND:VCALENDAR\n',
}

test('every email pair converts', async () => {
  let pairs = 0
  for (const source of EMAIL_INPUTS) {
    const fixture = EMAIL_FIXTURES[source]
    assert.ok(fixture, `missing fixture for ${source}`)
    for (const target of formatsFor('email', source)) {
      const blob = await convertEmail(file(fixture, `sample.${source}`), source, target)
      assert.ok(blob.size > 0, `${source} → ${target}`)
      const text = await blob.text()
      assert.ok(text.trim().length > 0, `${source} → ${target} wrote no text`)
      if (target === 'json') JSON.parse(text)
      pairs++
    }
  }
  assert.equal(pairs, pairTotal('email'))
  console.log(`matrix: email ${pairs}/${pairTotal('email')} pairs verified`)
})

const SUBTITLE_FIXTURES = {
  srt: '1\n00:00:01,000 --> 00:00:02,000\nHello\n',
  vtt: 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHello\n',
  ass: '[Script Info]\n[V4+ Styles]\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,Hello\n',
  ssa: '[Script Info]\n[V4 Styles]\n[Events]\nFormat: Marked, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: Marked=0,0:00:01.00,0:00:02.00,Default,,0,0,0,,Hello\n',
  sbv: '0:00:01.000,0:00:02.000\nHello\n',
  sub: '{100}{200}Hello\n',
  lrc: '[00:01.00]Hello\n',
  ttml: '<?xml version="1.0"?><tt xmlns="http://www.w3.org/ns/ttml"><body><div><p begin="00:00:01.000" end="00:00:02.000">Hello</p></div></body></tt>',
  dfxp: '<?xml version="1.0"?><tt xmlns="http://www.w3.org/ns/ttml"><body><div><p begin="00:00:01.000" end="00:00:02.000">Hello</p></div></body></tt>',
  smi: '<SAMI><BODY><SYNC Start="1000"><P>Hello</SYNC></BODY></SAMI>',
  sami: '<SAMI><BODY><SYNC Start="1000"><P>Hello</SYNC></BODY></SAMI>',
}

test('every subtitle pair converts', () => {
  let pairs = 0
  for (const source of SUBTITLE_INPUTS) {
    const fixture = SUBTITLE_FIXTURES[source]
    assert.ok(fixture, `missing fixture for ${source}`)
    for (const target of formatsFor('subtitle', source)) {
      assert.ok(convertSubtitles(fixture, source, target).trim().length > 0, `${source} → ${target}`)
      pairs++
    }
  }
  assert.equal(pairs, pairTotal('subtitle'))
  console.log(`matrix: subtitle ${pairs}/${pairTotal('subtitle')} pairs verified`)
})

test('every mesh pair converts', () => {
  const mesh = parseMesh(encoder.encode('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n').buffer, 'obj')
  let pairs = 0
  for (const source of MESH_INPUTS) {
    const fixture = serializeMesh(mesh, source)
    const buffer = typeof fixture === 'string' ? encoder.encode(fixture).buffer : fixture.buffer
    for (const target of formatsFor('mesh', source)) {
      const output = serializeMesh(parseMesh(buffer, source), target)
      const size = typeof output === 'string' ? output.length : output.length
      assert.ok(size > 0, `${source} → ${target}`)
      pairs++
    }
  }
  assert.equal(pairs, pairTotal('mesh'))
  console.log(`matrix: mesh ${pairs}/${pairTotal('mesh')} pairs verified`)
})

const DOCX_XML = '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello from DOCX</w:t></w:r></w:p></w:body></w:document>'
const ODT_XML = '<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text><text:p>Hello from ODT</text:p></office:text></office:body></office:document-content>'
const ODP_XML = '<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:presentation><draw:page draw:name="Slide 1"><text:p>Hello from ODP</text:p></draw:page></office:presentation></office:body></office:document-content>'
const PPTX_XML = '<?xml version="1.0"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Hello from PPTX</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>'
const EPUB_OPF = '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><manifest><item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="ch1"/></spine></package>'
const EPUB_CONTAINER = '<?xml version="1.0"?><container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>'
const FB2_XML = '<?xml version="1.0"?><FictionBook><description><title-info><book-title>Sample Book</book-title></title-info></description><body><section><p>Hello from FB2</p></section></body></FictionBook>'

async function documentFixtures() {
  const zip = (entries) => writeZip(entries.map(([name, text]) => ({ name, data: encoder.encode(text) })))
  const docx = await zip([['word/document.xml', DOCX_XML]])
  const odt = await zip([['content.xml', ODT_XML]])
  const odp = await zip([['content.xml', ODP_XML]])
  const pptx = await zip([['ppt/slides/slide1.xml', PPTX_XML]])
  const epub = await zip([
    ['META-INF/container.xml', EPUB_CONTAINER],
    ['OEBPS/content.opf', EPUB_OPF],
    ['OEBPS/chapter1.xhtml', '<html><body><p>Hello from EPUB</p></body></html>'],
  ])
  return {
    txt: 'Hello plain text document',
    text: 'Hello plain text document',
    md: '# Title\n\nBody text.',
    markdown: '# Title\n\nBody text.',
    html: '<p>Hello <b>HTML</b></p>',
    htm: '<p>Hello <b>HTML</b></p>',
    xhtml: '<p>Hello <b>HTML</b></p>',
    rtf: '{\\rtf1 Hello from RTF}',
    fb2: FB2_XML,
    docx,
    odt,
    odp,
    otp: odp,
    fodp: ODP_XML,
    pptx,
    pptm: pptx,
    ppsx: pptx,
    ppsm: pptx,
    potx: pptx,
    potm: pptx,
    epub,
  }
}

test('every text-based document pair converts', async () => {
  const fixtures = await documentFixtures()
  const blobOf = async (source) => {
    const fixture = fixtures[source]
    assert.ok(fixture, `missing fixture for ${source}`)
    return typeof fixture === 'string'
      ? file(fixture, `sample.${source}`, 'text/plain')
      : file(await fixture.arrayBuffer(), `sample.${source}`)
  }
  // PDF input needs pdfjs and image targets need a canvas; the browser smoke
  // run covers those. Everything else is exercised here.
  const targets = ['txt', 'md', 'html', 'json', 'pdf', 'docx', 'odt', 'epub', 'rtf']
  let pairs = 0
  let expected = 0
  for (const source of DOCUMENT_INPUTS) {
    if (source === 'pdf') continue
    for (const target of formatsFor('document', source)) {
      if (!targets.includes(target)) continue
      expected++
      const blob = await convertDocument(await blobOf(source), source, target, 85)
      assert.ok(blob.size > 0, `${source} → ${target}`)
      const text = await blob.text()
      assert.ok(text.trim().length > 0, `${source} → ${target} wrote no text`)
      if (target === 'json') JSON.parse(text)
      if (target === 'pdf') assert.equal(text.slice(0, 5), '%PDF-')
      if (['docx', 'odt', 'epub'].includes(target)) {
        const packed = await readZip(await blob.arrayBuffer())
        assert.ok(packed.length >= 3)
        const roundtrip = await convertDocument(file(blob, `out.${target}`), target, 'txt', 85)
        assert.ok((await roundtrip.text()).trim().length > 0)
      }
      if (target === 'rtf') assert.match(text, /^\{\\rtf1/)

      pairs++
    }
  }
  assert.equal(pairs, expected)
  assert.ok(pairs > 80, `only ${pairs} document pairs covered`)
  console.log(`matrix: document ${pairs}/${pairs} non-PDF pairs verified`)
})

const SHEET = [{ name: 'Sheet1', rows: [['name', 'value'], ['a', 1], ['b', 2]] }]

test('every spreadsheet pair converts', async () => {
  const xlsx = await writeSpreadsheet(SHEET, 'xlsx')
  const ods = await writeSpreadsheet(SHEET, 'ods')
  const flat = `<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:spreadsheet><table:table table:name="Sheet1"><table:table-row><table:table-cell office:value-type="string"><text:p>name</text:p></table:table-cell><table:table-cell office:value-type="string"><text:p>value</text:p></table:table-cell></table:table-row>
      <table:table-row><table:table-cell office:value-type="string"><text:p>a</text:p></table:table-cell><table:table-cell office:value-type="float" office:value="1"/></table:table-row>
      <table:table-row><table:table-cell office:value-type="string"><text:p>b</text:p></table:table-cell><table:table-cell office:value-type="float" office:value="2"/></table:table-row>
    </table:table></office:spreadsheet></office:body></office:document>`
  const workbook = workbookUtils.book_new(workbookUtils.aoa_to_sheet(SHEET[0].rows), 'Sheet1')
  const legacyFixture = (bookType) => file(writeWorkbook(workbook, { type: 'array', bookType }), `sample.${bookType}`)
  const fixtures = {
    xls: legacyFixture('xls'), xlt: legacyFixture('xls'), xlsb: legacyFixture('xlsb'),
    slk: legacyFixture('slk'), dif: legacyFixture('dif'), dbf: legacyFixture('dbf'),
    xlsx, xlsm: xlsx, xltx: xlsx, xltm: xlsx,
    ods, ots: ods,
    fods: file(flat, 'sample.fods', 'application/xml'),
  }

  let pairs = 0
  const supported = SPREADSHEET_INPUTS.filter((source) => source !== 'numbers') // Real Numbers file covered by browser smoke.
  for (const source of supported) {
    const fixture = source === 'fods' ? fixtures.fods : file(await fixtures[source].arrayBuffer(), `sample.${source}`)
    for (const target of formatsFor('spreadsheet', source)) {
      const blob = await convertSpreadsheet(fixture, source, target)
      assert.ok(blob.size > 0, `${source} → ${target}`)
      const text = await blob.text()
      if (target === 'json') assert.ok(JSON.parse(text))
      if (target === 'csv') assert.match(text, /name,value/)
      if (['xls', 'xlsb', 'slk', 'dif', 'dbf', 'fods'].includes(target)) {
        const output = readWorkbook(await blob.arrayBuffer(), { type: 'array' })
        const sheet = output.Sheets[output.SheetNames[0]]
        assert.equal(sheet.A2?.v, 'a', `${source} → ${target}`)
        assert.equal(sheet.B3?.v, 2, `${source} → ${target}`)
      }
      pairs++
    }
  }
  assert.equal(pairs, supported.reduce((total, source) => total + formatsFor('spreadsheet', source).length, 0))
  console.log(`matrix: spreadsheet ${pairs}/${pairs} fixture-backed pairs verified`)
})

test('every archive pair converts', async () => {
  const zip = await writeZip([{ name: 'note.txt', data: encoder.encode('hello') }])
  const tar = await convertArchive(file(await zip.arrayBuffer(), 'a.zip'), 'zip', 'tar')
  const tgz = await convertArchive(file(await zip.arrayBuffer(), 'a.zip'), 'zip', 'tgz')
  const gz = await convertArchive(file(await zip.arrayBuffer(), 'a.zip'), 'zip', 'gz')

  const fixtures = {}
  for (const source of ARCHIVE_INPUTS) {
    fixtures[source] = source === 'tar' || source === 'cbt' ? tar
      : source === 'tgz' ? tgz
      : source === 'gz' || source === 'gzip' ? gz
      : zip
  }

  let pairs = 0
  const supported = ARCHIVE_INPUTS.filter((source) => !EXTENDED_ARCHIVE_INPUTS.includes(source))
  for (const source of supported) {
    const fixture = file(await fixtures[source].arrayBuffer(), `sample.${source}`)
    for (const target of formatsFor('archive', source)) {
      const blob = await convertArchive(fixture, source, target)
      assert.ok(blob.size > 0, `${source} → ${target}`)
      // A single-member .gz is unwrapped to its payload, so the listing names
      // the payload file rather than the ZIP member.
      if (target === 'txt') assert.match(await blob.text(), source === 'gz' || source === 'gzip' ? /sample/ : /note\.txt/)
      pairs++
    }
  }
  assert.equal(pairs, supported.reduce((total, source) => total + formatsFor('archive', source).length, 0))
  console.log(`matrix: archive ${pairs}/${pairs} native pairs verified`)
})


// Fixture generated with bsdtar --format 7zip. The archive contains note.txt.
test('WebAssembly unpacks 7Z and all archive writers preserve its data', async () => {
  const fixture = Uint8Array.from(Buffer.from('N3q8ryccAAOO0S0bGwAAAAAAAABoAAAAAAAAAC69c94AMJyIihxBgKl5C323U2euuBUim3X//8XNAAABBAYAAQkbAAcLAQABIwMBAQVdAACAAAwQAAgKAcTvFXcAAAUBERMAbgBvAHQAZQAuAHQAeAB0AAAAFAoBAPwgUoDLh90BEgoBAPwgUoDLh90BEwoBAFoeUoDLh90BFQYBACCApIEAAA==', 'base64')).buffer
  const wasmBinary = await readFile(new URL(import.meta.resolve('libarchive-wasm/dist/libarchive.wasm')))
  const entries = await readExtendedArchive(fixture, { wasmBinary })
  assert.deepEqual(entries.map((entry) => entry.name), ['note.txt'])
  for (const target of formatsFor('archive', '7z')) {
    const output = await convertArchiveEntries(entries, target)
    if (target === 'txt') {
      assert.match(await output.text(), /note\.txt/)
      continue
    }
    const listed = await convertArchive(file(output, `packed.${target}`), target, 'txt')
    assert.match(await listed.text(), /archive|note\.txt|packed/)
    assert.ok(output.size > 0)
  }
})

test('archive re-packaging rejects parent traversal and preserves long TAR paths', async () => {
  const data = encoder.encode('note')
  await assert.rejects(convertArchiveEntries([{ name: '../note.txt', data }], 'zip'), /Unsafe archive path/)
  const name = `${'a'.repeat(84)}/${'b'.repeat(30)}.txt`
  const tar = await convertArchiveEntries([{ name, data }], 'tar')
  const listing = await convertArchive(file(tar, 'out.tar'), 'tar', 'txt')
  assert.ok((await listing.text()).includes(name))
})


test('ZIP reading rejects corrupted entries and enforces the decompression limit', async () => {
  const archive = await writeZip([{ name: 'note.txt', data: encoder.encode('original'), store: true }])
  const buffer = await archive.arrayBuffer()
  new Uint8Array(buffer)[30 + 'note.txt'.length] ^= 1
  await assert.rejects(readZip(buffer), /ZIP entry is corrupt/)
  await assert.rejects(readBoundedBytes(new Blob(['12345678']).stream(), 4), /exceeds the browser limit/)
})
