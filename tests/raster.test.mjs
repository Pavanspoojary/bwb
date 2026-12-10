import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { ImageMagick, MagickColors } from '@imagemagick/magick-wasm'
import { CONVERSION_COUNT, IMAGE_OUTPUTS, formatsFor } from '../src/lib/converters/file-formats.ts'
import { encodeRaster, initRaster } from '../src/lib/converters/raster.ts'
import { convertData } from '../src/lib/converters/data.ts'

test('catalog exposes at least 1,500 distinct conversions', () => {
  assert.ok(CONVERSION_COUNT >= 1500)
  assert.equal(new Set(IMAGE_OUTPUTS).size, IMAGE_OUTPUTS.length)
})

test('each raster conversion writes a readable output for a sample image', async () => {
  const wasm = new URL(import.meta.resolve('@imagemagick/magick-wasm/magick.wasm'))
  await initRaster(await readFile(wasm))
  const seed = ImageMagick.read(MagickColors.Red, 32, 32, (image) =>
    image.write('PNG', (bytes) => Uint8Array.from(bytes).buffer)
  )

  for (const source of IMAGE_OUTPUTS) {
    const buffer = encodeRaster({ buffer: seed, source: 'png', target: source, quality: 85 })

    for (const target of formatsFor('image', source)) {
      if (target === 'svg') continue
      const output = new Uint8Array(encodeRaster({ buffer, source, target, quality: 85 }))
      if (target === 'pdf') {
        assert.equal(new TextDecoder().decode(output.subarray(0, 5)), '%PDF-')
      } else {
        ImageMagick.read(output, target.toUpperCase(), (image) => {
          assert.equal(image.width, 32, `${source} → ${target}`)
          assert.equal(image.height, 32, `${source} → ${target}`)
        })
      }
    }
  }
})

test('CSV rows export as one XML document and retain literal header names in JSON', () => {
  const csv = '__proto__,2-name\nExample,7\nSecond,8'
  assert.deepEqual(JSON.parse(convertData(csv, 'csv', 'json'))[0], { ['__proto__']: 'Example', '2-name': 7 })
  const xml = convertData(csv, 'csv', 'xml')
  assert.match(xml, /^<\?xml [^\n]+\?>\n<data>\n[\s\S]+\n<\/data>$/)
  assert.match(xml, /<_2-name>7<\/_2-name>/)
  assert.equal(xml.match(/<item>/g)?.length, 2)
})
