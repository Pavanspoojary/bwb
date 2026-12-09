import test from 'node:test'
import assert from 'node:assert/strict'
import { tracePixels, toVectorDxf, toVectorPdf, toVectorSvg } from '../src/lib/converters/vector-trace.ts'

const options = { mode: 'mono', colors: 4, curve: 0.7, detail: 6, threshold: 128 }

function ring({ transparent = false, color = [0, 0, 0] } = {}) {
  const width = 64
  const height = 48
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const radius = Math.hypot(x - 32, y - 24)
      const foreground = radius < 20 && radius > 9
      data.set(foreground ? [...color, 255] : [255, 255, 255, transparent ? 0 : 255], (y * width + x) * 4)
    }
  }
  return { width, height, data }
}

test('color SVG keeps a transparent background and traces curved paths including holes', async () => {
  const trace = tracePixels(ring({ transparent: true, color: [255, 0, 0] }), { ...options, mode: 'color' })
  assert.equal(trace.shapes.length, 1)
  assert.equal(trace.shapes[0].contours.length, 2)
  const svg = await toVectorSvg(trace).text()
  assert.match(svg, /viewBox="0 0 64 48"/)
  assert.match(svg, /fill="rgb\(255,0,0\)" fill-rule="evenodd" d="M[^"]+ Z M/)
  assert.match(svg, / Q[\d.]+ [\d.]+ [\d.]+ [\d.]+/)
  assert.doesNotMatch(svg, /<image|data:image/)
})

test('monochrome traces export as PDF drawing commands', async () => {
  const trace = tracePixels(ring(), options)
  const bytes = await toVectorPdf(trace).text()
  assert.match(bytes, /^%PDF-1.4/)
  assert.match(bytes, /\/MediaBox \[0 0 64 48\]/)
  assert.match(bytes, / c\nh\nf\*/)
  assert.doesNotMatch(bytes, /\/Subtype \/Image/)
  assert.equal(Number(bytes.match(/startxref\n(\d+)/)[1]), bytes.indexOf('xref\n'))
})

test('DXF includes closed inner and outer outlines with millimeter coordinates', async () => {
  const dxf = await toVectorDxf(tracePixels(ring(), options), 128).text()
  assert.match(dxf, /\$INSUNITS\n70\n4/)
  const outlines = [...dxf.matchAll(/LWPOLYLINE\n.*?\n90\n(\d+)\n70\n1\n(.*?)(?=\n0\n)/gs)]
  assert.equal(outlines.length, 2)
  const vertices = outlines.map(([, count, coordinates]) => {
    const points = [...coordinates.matchAll(/10\n([\d.]+)\n20\n([\d.]+)/g)]
    assert.equal(points.length, Number(count))
    assert.notEqual(points[0][0], points.at(-1)[0])
    return points.map((point) => Number(point[1]))
  })
  assert.ok(Math.abs(Math.max(...vertices[0]) - Math.min(...vertices[0]) - 78) < 2)
})

test('blank monochrome input reports when no paths can be traced', () => {
  const image = ring()
  image.data.fill(255)
  assert.throws(() => tracePixels(image, { ...options, threshold: 255 }), /No shapes found/)
})
