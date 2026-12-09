import assert from 'node:assert/strict'
import { test } from 'node:test'
import { convertData } from '../src/lib/converters/data.ts'
import { convertEmail } from '../src/lib/converters/email.ts'
import { parseMesh, serializeMesh } from '../src/lib/converters/mesh.ts'
import { readZip } from '../src/lib/converters/zip.ts'
import { sheetFromJson, writeSpreadsheet } from '../src/lib/converters/spreadsheet.ts'
import { MEDIA_TARGETS } from '../src/lib/converters/media.ts'
import { AUDIO_OUTPUTS, VIDEO_OUTPUTS } from '../src/lib/converters/file-formats.ts'

test('JSON5 and JSONC parse comments, bare keys and trailing commas', () => {
  const input = `// config\n{\n  name: 'BWB',\n  nested: { ok: true, list: [1, 2,], },\n  note: 'it\\'s, } fine',\n}`
  assert.deepEqual(JSON.parse(convertData(input, 'json5', 'json', false)), {
    name: 'BWB',
    nested: { ok: true, list: [1, 2] },
    note: "it's, } fine",
  })
  assert.deepEqual(JSON.parse(convertData('{"a":1,/*x*/"b":[2,],}', 'jsonc', 'json', false)), { a: 1, b: [2] })
})

test('properties files parse escapes and write back as flat keys', () => {
  const input = '# comment\napp.name = BuiltWhileBroke\napp.debug: false\nunicode=hi\\u0021\n'
  const parsed = JSON.parse(convertData(input, 'properties', 'json', false))
  assert.deepEqual(parsed, { 'app.name': 'BuiltWhileBroke', 'app.debug': false, unicode: 'hi!' })
  assert.equal(convertData('{"a":{"b":1}}', 'json', 'properties', false), 'a.b=1')
})

test('glTF and GLB mesh output reads back', () => {
  const obj = 'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'
  const mesh = parseMesh(new TextEncoder().encode(obj).buffer, 'obj')

  const gltf = serializeMesh(mesh, 'gltf')
  assert.equal(typeof gltf, 'string')
  assert.equal(parseMesh(new TextEncoder().encode(gltf).buffer, 'gltf').faces.length, 1)

  const glb = serializeMesh(mesh, 'glb')
  assert.ok(glb instanceof Uint8Array)
  assert.equal(new TextDecoder().decode(glb.subarray(0, 4)), 'glTF')
  assert.equal(parseMesh(glb.buffer, 'glb').faces.length, 1)
})

test('XLSX and ODS writers produce readable packages', async () => {
  const sheets = [{ name: 'Sheet1', rows: [['name', 'count'], ['alpha', 2], ['beta', true]] }]

  const xlsx = await readZip(await (await writeSpreadsheet(sheets, 'xlsx')).arrayBuffer())
  assert.ok(xlsx.some((entry) => entry.name === 'xl/workbook.xml'))
  const sheet = xlsx.find((entry) => entry.name === 'xl/worksheets/sheet1.xml')
  const markup = new TextDecoder().decode(sheet.data)
  assert.match(markup, /t="inlineStr"/)
  assert.match(markup, /<v>2<\/v>/)

  const odsBlob = await writeSpreadsheet(sheets, 'ods')
  const odsBytes = await odsBlob.arrayBuffer()
  assert.equal(new DataView(odsBytes).getUint16(8, true), 0, 'ODF mimetype must be stored')
  const ods = await readZip(odsBytes)
  assert.equal(ods[0].name, 'mimetype')
  assert.equal(new TextDecoder().decode(ods[0].data), 'application/vnd.oasis.opendocument.spreadsheet')
  assert.ok(ods.some((entry) => entry.name === 'content.xml'))
})

test('native media output plans match declared formats', () => {
  const declared = new Set([...VIDEO_OUTPUTS, ...AUDIO_OUTPUTS])
  for (const target of Object.keys(MEDIA_TARGETS)) assert.ok(declared.has(target), target)
  for (const [target, spec] of Object.entries(MEDIA_TARGETS)) {
    assert.ok(spec.container, `${target} has no container`)
    assert.ok(spec.mime, `${target} has no MIME type`)
    assert.ok(spec.video?.length || spec.audio?.length, `${target} has no codec`)
  }
  for (const target of AUDIO_OUTPUTS) {
    assert.equal(MEDIA_TARGETS[target]?.video, undefined, `${target} must be audio-only`)
  }
})

test('parsed data becomes a spreadsheet sheet', () => {
  const sheet = sheetFromJson([{ name: 'alpha', count: 2 }, { name: 'beta', extra: true }])
  assert.deepEqual(sheet.rows, [
    ['name', 'count', 'extra'],
    ['alpha', 2, null],
    ['beta', null, true],
  ])
})

test('email, vCard and iCalendar text parses into JSON', async () => {
  const eml = 'From: Ada <ada@example.com>\nTo: Bob <bob@example.com>\nSubject: Hello\nDate: Wed, 2 Dec 2026 10:00:00 +0000\n\nBody line\n'
  const message = JSON.parse(await (await convertEmail(new File([eml], 'mail.eml'), 'eml', 'json')).text())
  assert.equal(message.type, 'message')
  assert.equal(message.items[0].subject, 'Hello')
  assert.equal(message.items[0].body.trim(), 'Body line')

  const vcf = 'BEGIN:VCARD\nVERSION:3.0\nFN:Ada Lovelace\nEMAIL:ada@example.com\nTEL:+123\nEND:VCARD\n'
  const contact = JSON.parse(await (await convertEmail(new File([vcf], 'card.vcf'), 'vcf', 'json')).text())
  assert.equal(contact.items[0].name, 'Ada Lovelace')
  assert.deepEqual(contact.items[0].emails, ['ada@example.com'])

  const ics = 'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Launch\nDTSTART:20261202T100000Z\nDTEND:20261202T110000Z\nEND:VEVENT\nEND:VCALENDAR\n'
  const event = JSON.parse(await (await convertEmail(new File([ics], 'event.ics'), 'ics', 'json')).text())
  assert.equal(event.items[0].summary, 'Launch')
  assert.equal(event.items[0].start, '20261202T100000Z')
})
