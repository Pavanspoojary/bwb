import { convertData, type DataFormat } from './data'
import { convertImageFile, type ImageTargetFormat } from './images'
import { isWorkbookOutput, type FileCategory, type ImageOutput, type MediaOutput, type RasterFormat } from './file-formats'
import type { RasterRequest } from './raster'

export interface FileOptions {
  quality: number
  maxWidth?: number
}

async function convertRaster(request: RasterRequest): Promise<Blob> {
  const worker = new Worker(new URL('./raster.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<Blob>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Image conversion timed out.')), 90_000)
      const fail = (error: string) => {
        clearTimeout(timer)
        reject(new Error(error))
      }
      worker.onerror = () => fail('The image engine could not load.')
      worker.onmessage = ({ data }: MessageEvent<{ output?: ArrayBuffer; error?: string }>) => {
        clearTimeout(timer)
        if (data.output) resolve(new Blob([data.output]))
        else fail(data.error ?? 'Image conversion failed.')
      }
      worker.postMessage(request, [request.buffer])
    })
  } finally {
    worker.terminate()
  }
}

const SIZE_LIMIT_MB: Record<FileCategory, number> = {
  image: 100, video: 300, audio: 300, document: 100, spreadsheet: 100, data: 10,
  email: 100, archive: 300, subtitle: 10, mesh: 200,
}

export async function convertFile(file: File, category: FileCategory, source: string, target: string, options: FileOptions) {
  const limit = SIZE_LIMIT_MB[category]
  if (file.size > limit * 1024 * 1024) throw new Error(`This file exceeds the ${limit} MB limit.`)
  if (!file.size) throw new Error('This file is empty.')
  if (category === 'data') {
    const input = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    if (target === 'pdf') {
      const { buildSimplePdf } = await import('./documents')
      return buildSimplePdf(input)
    }
    if (isWorkbookOutput(target)) {
      const { sheetFromJson, writeSpreadsheet } = await import('./spreadsheet')
      return writeSpreadsheet([sheetFromJson(JSON.parse(convertData(input, source as DataFormat, 'json')))], target)
    }
    const output = convertData(input, source as DataFormat, target as DataFormat)
    return new Blob([output], { type: target === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8' })
  }
  if (category === 'audio' || category === 'video') {
    const { convertMedia } = await import('./media')
    return convertMedia(file, target as MediaOutput, options.quality)
  }

  if (category === 'document') {
    const { convertDocument } = await import('./documents')
    return convertDocument(
      file,
      source as import('./documents').DocumentInput,
      target as import('./documents').DocumentOutput,
      options.quality,
      options.maxWidth
    )
  }

  if (category === 'spreadsheet') {
    const { convertSpreadsheet } = await import('./spreadsheet')
    return convertSpreadsheet(
      file,
      source as import('./spreadsheet').SpreadsheetInput,
      target as import('./spreadsheet').SpreadsheetOutput
    )
  }

  if (category === 'email') {
    const { convertEmail } = await import('./email')
    return convertEmail(
      file,
      source as import('./email').EmailInput,
      target as import('./email').EmailOutput
    )
  }

  if (category === 'archive') {
    const { convertArchive } = await import('./archive')
    return convertArchive(file, source, target as import('./archive').ArchiveTarget)
  }

  if (category === 'subtitle') {
    const { convertSubtitles } = await import('./subtitles')
    const input = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    const output = convertSubtitles(input, source, target as import('./subtitles').SubtitleTarget)
    return new Blob([output], { type: 'text/plain;charset=utf-8' })
  }

  if (category === 'mesh') {
    const { parseMesh, serializeMesh } = await import('./mesh')
    const mesh = parseMesh(await file.arrayBuffer(), source)
    const output = serializeMesh(mesh, target as import('./mesh').MeshTarget, file.name.replace(/\.[^.]+$/, ''))
    const part: BlobPart = typeof output === 'string' ? output : output.buffer as ArrayBuffer
    return new Blob([part], { type: target === 'glb' ? 'model/gltf-binary' : 'text/plain;charset=utf-8' })
  }

  if (source === 'svg' || source === 'svgz') {
    // Decode as an image so scripts and external SVG resources stay disabled.
    const data = source === 'svgz' ? await (async () => {
      const { readBoundedBytes } = await import('./zip')
      const bytes = await readBoundedBytes(file.stream().pipeThrough(new DecompressionStream('gzip')), 20 * 1024 * 1024)
      return new Blob([bytes])
    })() : file
    if (target === 'svg') return new Blob([await data.arrayBuffer()], { type: 'image/svg+xml' })
    const svg = new File([data], file.name, { type: 'image/svg+xml' })
    const nativeTargets = ['png', 'jpeg', 'webp']
    const nativeTarget = nativeTargets.includes(target) ? target as ImageTargetFormat : 'png'
    const { blob } = await convertImageFile(svg, {
      targetFormat: nativeTarget,
      quality: options.quality / 100,
      maxWidth: options.maxWidth,
    })
    if (nativeTargets.includes(target)) return blob
    return convertRaster({ ...options, buffer: await blob.arrayBuffer(), source: 'png', target: target as ImageOutput })
  }

  if (target === 'svg') {
    const pngBlob = source === 'png'
      ? file
      : await convertRaster({ ...options, buffer: await file.arrayBuffer(), source: source as RasterFormat, target: 'png' })
    const bmp = await createImageBitmap(pngBlob)
    try {
      const maxDim = Math.min(1024, Math.max(bmp.width, bmp.height))
      const scale = Math.min(1, maxDim / Math.max(1, Math.max(bmp.width, bmp.height)))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bmp.width * scale))
      canvas.height = Math.max(1, Math.round(bmp.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D unavailable.')
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const { toVectorSvg, tracePixels } = await import('./vector-trace')
      const trace = tracePixels(
        { width: canvas.width, height: canvas.height, data: new Uint8ClampedArray(imgData.data.buffer) },
        { mode: 'color', colors: 16, curve: 1, detail: 8, threshold: 128 },
      )
      return toVectorSvg(trace)
    } finally {
      bmp.close()
    }
  }

  return convertRaster({ ...options, buffer: await file.arrayBuffer(), source: source as RasterFormat, target: target as ImageOutput })
}
