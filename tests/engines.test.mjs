import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { ImageMagick, MagickColors } from '@imagemagick/magick-wasm'
import {
  CONVERSION_COUNT,
  FILE_CATEGORIES,
  FILE_GROUPS,
  IMAGE_OUTPUTS,
  fileCategory,
  formatsFor,
} from '../src/lib/converters/file-formats.ts'
import { CATALOG, CATALOG_EXTENSION_COUNT, catalogEntry } from '../src/lib/converters/catalog.ts'
import { encodeRaster, initRaster } from '../src/lib/converters/raster.ts'
import { readZip, writeZip } from '../src/lib/converters/zip.ts'
import { convertSubtitles, parseSubtitles } from '../src/lib/converters/subtitles.ts'
import { parseMesh, serializeMesh } from '../src/lib/converters/mesh.ts'

test('catalog indexes over a thousand extensions and every engine format is catalogued', () => {
  assert.ok(CATALOG_EXTENSION_COUNT > 1_000, `indexed ${CATALOG_EXTENSION_COUNT}`)
  assert.ok(CONVERSION_COUNT > 2_000, `live conversions ${CONVERSION_COUNT}`)
  assert.equal(new Set(IMAGE_OUTPUTS).size, IMAGE_OUTPUTS.length)
  for (const category of FILE_CATEGORIES) {
    for (const source of FILE_GROUPS[category].inputs) {
      assert.ok(catalogEntry(source), `${category} input ${source} is missing from the catalog`)
      assert.equal(fileCategory(source), category, `${source} resolves to the wrong engine`)
    }
  }
  assert.ok(CATALOG.length >= 26)
  // ImageMagick writes these; the catalog must describe them too.
  for (const format of IMAGE_OUTPUTS) assert.ok(catalogEntry(format), `${format} missing from catalog`)
})

test('raster outputs are readable after encoding', async () => {
  const wasm = new URL(import.meta.resolve('@imagemagick/magick-wasm/magick.wasm'))
  await initRaster(await readFile(wasm))

  const source = 'png'
  const targets = formatsFor('image', source)
  assert.ok(targets.length > 40)

  for (const target of targets) {
    if (target === 'svg') continue
    const buffer = ImageMagick.read(MagickColors.Red, 32, 32, (image) =>
      image.write(source.toUpperCase(), (bytes) => Uint8Array.from(bytes).buffer)
    )
    const output = new Uint8Array(encodeRaster({ buffer, source, target, quality: 85 }))
    if (target === 'pdf') {
      assert.equal(new TextDecoder().decode(output.subarray(0, 5)), '%PDF-')
    } else {
      ImageMagick.read(output, target.toUpperCase(), (image) => {
        assert.equal(image.width, 32, `png → ${target}`)
      })
    }
  }
})

test('every writable format round-trips through its own encoder', async () => {
  const wasm = new URL(import.meta.resolve('@imagemagick/magick-wasm/magick.wasm'))
  await initRaster(await readFile(wasm))

  for (const source of IMAGE_OUTPUTS) {
    const buffer = ImageMagick.read(MagickColors.Blue, 16, 16, (image) =>
      image.write(source.toUpperCase(), (bytes) => Uint8Array.from(bytes).buffer)
    )
    const output = new Uint8Array(encodeRaster({ buffer, source, target: 'png', quality: 90 }))
    ImageMagick.read(output, 'PNG', (image) => assert.equal(image.width, 16, `${source} → png`))
  }
})

test('ZIP writer output can be read back', async () => {
  const entries = [
    { name: 'readme.txt', data: new TextEncoder().encode('hello world'.repeat(40)) },
    { name: 'nested/data.bin', data: new Uint8Array([1, 2, 3, 4, 5]) },
  ]
  const blob = await writeZip(entries)
  const read = await readZip(await blob.arrayBuffer())
  assert.deepEqual(read.map((entry) => entry.name), ['readme.txt', 'nested/data.bin'])
  assert.equal(new TextDecoder().decode(read[0].data), 'hello world'.repeat(40))
  assert.deepEqual([...read[1].data], [1, 2, 3, 4, 5])
})

test('subtitle conversion keeps timing across formats', () => {
  const srt = '1\n00:00:01,500 --> 00:00:03,000\nFirst line\n\n2\n00:00:04,250 --> 00:00:06,000\nSecond\nline\n'
  const cues = parseSubtitles(srt, 'srt')
  assert.equal(cues.length, 2)
  assert.equal(cues[0].start, 1500)
  assert.equal(cues[1].text, 'Second\nline')

  const vtt = convertSubtitles(srt, 'srt', 'vtt')
  assert.match(vtt, /^WEBVTT/)
  assert.match(vtt, /00:00:01\.500 --> 00:00:03\.000/)
  assert.equal(parseSubtitles(vtt, 'vtt')[1].end, 6000)

  const ass = convertSubtitles(srt, 'srt', 'ass')
  assert.match(ass, /Dialogue: 0,0:00:01\.50,0:00:03\.00,Default/)
  assert.equal(parseSubtitles(ass, 'ass')[0].start, 1500)
})

test('OBJ converts to STL and PLY and back', () => {
  const obj = 'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'
  const mesh = parseMesh(new TextEncoder().encode(obj).buffer, 'obj')
  assert.equal(mesh.faces.length, 1)

  const stl = serializeMesh(mesh, 'stl')
  assert.match(stl, /facet normal 0 0 1/)
  assert.equal(parseMesh(new TextEncoder().encode(stl).buffer, 'stl').faces.length, 1)

  const ply = serializeMesh(mesh, 'ply')
  assert.match(ply, /element vertex 3/)
  assert.equal(parseMesh(new TextEncoder().encode(ply).buffer, 'ply').faces.length, 1)
})
