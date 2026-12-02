import { convertData, type DataFormat } from './data'
import { convertImageFile, type ImageTargetFormat } from './images'
import type { FileCategory, ImageOutput, MediaOutput, RasterFormat } from './file-formats'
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

export async function convertFile(file: File, category: FileCategory, source: string, target: string, options: FileOptions) {
  const limit = category === 'data' ? 10 : 100
  if (file.size > limit * 1024 * 1024) throw new Error(`This file exceeds the ${limit} MB limit.`)
  if (!file.size) throw new Error('This file is empty.')
  if (category === 'data') {
    const input = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    const output = convertData(input, source as DataFormat, target as DataFormat)
    return new Blob([output], { type: 'text/plain;charset=utf-8' })
  }
  if (category === 'audio' || category === 'video') {
    const { convertMedia } = await import('./media')
    return convertMedia(file, source, target as MediaOutput)
  }

  if (source === 'pdf') {
    const { renderPdfToBlob } = await import('./pdf')
    const nativeTargets = ['png', 'jpeg', 'webp']
    const nativeTarget = nativeTargets.includes(target) ? target as ImageTargetFormat : 'png'
    const blob = await renderPdfToBlob(file, nativeTarget, options.quality / 100, options.maxWidth)
    if (nativeTargets.includes(target)) return blob
    return convertRaster({ ...options, buffer: await blob.arrayBuffer(), source: 'png', target: target as ImageOutput })
  }

  if (source === 'svg') {
    // Decode as an image so scripts and external SVG resources stay disabled.
    const svg = new File([file], file.name, { type: 'image/svg+xml' })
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

  return convertRaster({ ...options, buffer: await file.arrayBuffer(), source: source as RasterFormat, target: target as ImageOutput })
}
