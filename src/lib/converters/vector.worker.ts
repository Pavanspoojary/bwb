import { toVectorDxf, toVectorPdf, toVectorSvg, tracePixels, type TraceOptions, type VectorFormat } from './vector-trace'

export interface VectorRequest {
  pixels: ImageData
  options: TraceOptions
  format: VectorFormat
  widthMm: number
}

self.onmessage = ({ data }: MessageEvent<VectorRequest>) => {
  try {
    const trace = tracePixels(data.pixels, data.options)
    const preview = toVectorSvg(trace)
    const output = data.format === 'svg' ? preview : data.format === 'pdf'
      ? toVectorPdf(trace)
      : toVectorDxf(trace, data.widthMm)
    self.postMessage({ output, preview })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Vector tracing failed.' })
  }
}
