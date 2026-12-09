import ImageTracer from 'imagetracerjs'
import { writePdfObjects } from './pdf-writer.ts'

export type VectorFormat = 'svg' | 'dxf' | 'pdf'
export interface TraceOptions {
  mode: 'color' | 'mono'
  colors: number
  curve: number
  detail: number
  threshold: number
}

type Segment = { type: 'L'; x1: number; y1: number; x2: number; y2: number } |
  { type: 'Q'; x1: number; y1: number; x2: number; y2: number; x3: number; y3: number }
type Color = { r: number; g: number; b: number; a: number }
type Contour = Segment[]
type Shape = { color: Color; contours: Contour[] }
type Trace = { width: number; height: number; shapes: Shape[] }
type Pixels = { width: number; height: number; data: Uint8ClampedArray }

// ImageTracer exposes this object via CommonJS. Keep its structure at the boundary.
const tracer = ImageTracer as {
  imagedataToTracedata(image: Pixels, options: Record<string, number | boolean | Color[]>): {
    palette: Color[]
    layers: { segments: Contour; isholepath: boolean; holechildren: number[] }[][]
  }
}

export function tracePixels({ width, height, data }: Pixels, options: TraceOptions): Trace {
  const mono = options.mode === 'mono'
  const transparent = !mono && data.some((value, index) => index % 4 === 3 && value < 128)
  const colorScale = transparent ? 255 / 63 : 1
  const bins = new Map<number, { count: number; color: Color }>()
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3] / 255
    if (mono) {
      const luminance = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      data[i] = data[i + 1] = data[i + 2] = Math.round(luminance * alpha + 255 * (1 - alpha)) < options.threshold ? 0 : 255
      data[i + 3] = 255
    } else if (alpha < 0.5) {
      data.fill(0, i, i + 4)
    } else {
      // Keep every opaque RGB distance below the alpha distance to the transparent entry.
      const key = ((data[i] >> 4) << 8) + ((data[i + 1] >> 4) << 4) + (data[i + 2] >> 4)
      const r = data[i] = Math.round(data[i] / colorScale)
      const g = data[i + 1] = Math.round(data[i + 1] / colorScale)
      const b = data[i + 2] = Math.round(data[i + 2] / colorScale)
      data[i + 3] = 255
      const bin = bins.get(key)
      if (bin) {
        bin.count++
      } else {
        bins.set(key, { count: 1, color: { r, g, b, a: 255 } })
      }
    }
  }

  const palette = mono
    ? [{ r: 0, g: 0, b: 0, a: 255 }, { r: 255, g: 255, b: 255, a: 255 }]
    : [...bins.values()].sort((a, b) => b.count - a.count).slice(0, options.colors).map((bin) => bin.color)
  if (transparent) palette.push({ r: 0, g: 0, b: 0, a: 0 })

  const result = tracer.imagedataToTracedata({ width, height, data }, {
    ltres: options.curve,
    qtres: options.curve,
    pathomit: options.detail,
    colorquantcycles: mono ? 1 : 3,
    pal: palette,
  })
  const shapes: Shape[] = []
  let complexity = 0
  result.layers.forEach((layer, index) => {
    const color = result.palette[index]
    if (color.a < 128 || (mono && index !== 0)) return
    for (const path of layer) {
      if (path.isholepath || !path.segments.length) continue
      const contours = [path.segments, ...path.holechildren.map((hole) => layer[hole].segments)]
        .filter((contour) => contour.length)
      for (const contour of contours) complexity += contour.length
      shapes.push({
        color: { r: Math.round(color.r * colorScale), g: Math.round(color.g * colorScale), b: Math.round(color.b * colorScale), a: color.a },
        contours,
      })
    }
  })
  if (!complexity) throw new Error('No shapes found. Try a different threshold or keep more detail.')
  if (complexity > 50_000) throw new Error('Too many paths. Reduce the detail or the number of colors.')
  return { width, height, shapes }
}

const round = (value: number) => String(Math.round(value * 10_000) / 10_000)

function svgPath(contour: Contour) {
  const start = contour[0]
  const commands = contour.map((segment) => segment.type === 'L'
    ? `L${round(segment.x2)} ${round(segment.y2)}`
    : `Q${round(segment.x2)} ${round(segment.y2)} ${round(segment.x3)} ${round(segment.y3)}`)
  return `M${round(start.x1)} ${round(start.y1)} ${commands.join(' ')} Z`
}

export function toVectorSvg({ width, height, shapes }: Trace) {
  const paths = shapes.map(({ color, contours }) =>
    `<path fill="rgb(${color.r},${color.g},${color.b})" fill-rule="evenodd" d="${contours.map(svgPath).join(' ')}"/>`
  )
  return new Blob([
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${paths.join('\n')}\n</svg>`,
  ], { type: 'image/svg+xml' })
}

export function toVectorPdf({ width, height, shapes }: Trace) {
  const point = (x: number, y: number) => `${round(x)} ${round(height - y)}`
  const ops: string[] = []
  for (const { color, contours } of shapes) {
    ops.push(`${round(color.r / 255)} ${round(color.g / 255)} ${round(color.b / 255)} rg`)
    for (const contour of contours) {
      const start = contour[0]
      ops.push(`${point(start.x1, start.y1)} m`)
      for (const segment of contour) {
        if (segment.type === 'L') {
          ops.push(`${point(segment.x2, segment.y2)} l`)
        } else {
          const { x1, y1, x2, y2, x3, y3 } = segment
          ops.push(`${point((x1 + 2 * x2) / 3, (y1 + 2 * y2) / 3)} ${point((x3 + 2 * x2) / 3, (y3 + 2 * y2) / 3)} ${point(x3, y3)} c`)
        }
      }
      ops.push('h')
    }
    ops.push('f*')
  }
  const stream = ops.join('\n')
  return writePdfObjects([
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << >> /Contents 4 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ])
}

export function toVectorDxf({ width, height, shapes }: Trace, widthMm: number) {
  const scale = widthMm / width
  const entities: string[] = []
  let totalVertices = 0

  for (const { contours } of shapes) {
    for (const contour of contours) {
      const vertices: string[] = []
      function add(x: number, y: number) {
        const vertex = `10\n${round(x * scale)}\n20\n${round((height - y) * scale)}`
        if (vertices.at(-1) !== vertex) vertices.push(vertex)
      }

      add(contour[0].x1, contour[0].y1)
      for (const segment of contour) {
        if (segment.type === 'L') {
          add(segment.x2, segment.y2)
        } else {
          const { x1, y1, x2, y2, x3, y3 } = segment
          // Subdivide by a 0.05 mm chord-error budget in DXF drawing units.
          const bend = Math.hypot(x1 - 2 * x2 + x3, y1 - 2 * y2 + y3) * scale
          const steps = Math.max(1, Math.ceil(Math.sqrt(bend / 0.2)))
          for (let step = 1; step <= steps; step++) {
            const t = step / steps
            const u = 1 - t
            add(u * u * x1 + 2 * u * t * x2 + t * t * x3, u * u * y1 + 2 * u * t * y2 + t * t * y3)
          }
        }
      }
      if (vertices.at(-1) === vertices[0]) vertices.pop()
      if (vertices.length < 3) continue
      totalVertices += vertices.length
      if (totalVertices > 250_000) throw new Error('Too many DXF vertices. Reduce detail or drawing width.')
      entities.push(`0\nLWPOLYLINE\n100\nAcDbEntity\n8\n0\n100\nAcDbPolyline\n90\n${vertices.length}\n70\n1\n${vertices.join('\n')}\n`)
    }
  }
  if (!entities.length) throw new Error('No closed outlines found for DXF export.')
  return new Blob([
    '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1015\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n',
    ...entities,
    '0\nENDSEC\n0\nEOF\n',
  ], { type: 'application/dxf' })
}
