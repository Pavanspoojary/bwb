export type ImageTargetFormat = 'png' | 'jpeg' | 'webp'

export interface ImageConversionOptions {
  targetFormat: ImageTargetFormat
  quality: number // 0.1 to 1.0
  maxWidth?: number
  backgroundColor?: string
}

export interface ImageConversionResult {
  blob: Blob
  url: string
  width: number
  height: number
  originalSize: number
  convertedSize: number
  durationMs: number
  outputName: string
}

const MIME_BY_FORMAT: Record<ImageTargetFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let idx = 0
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024
    idx++
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[idx]}`
}

function replaceExtension(filename: string, ext: string): string {
  const dot = filename.lastIndexOf('.')
  const base = dot > 0 ? filename.slice(0, dot) : filename
  return `${base}.${ext}`
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode image file in this browser.'))
    img.src = src
  })
}

export async function convertImageFile(
  file: File,
  options: ImageConversionOptions
): Promise<ImageConversionResult> {
  const start = performance.now()
  const objectUrl = URL.createObjectURL(file)

  try {
    const img = await loadImageElement(objectUrl)
    const naturalW = img.naturalWidth || 800
    const naturalH = img.naturalHeight || 600

    let targetW = naturalW
    let targetH = naturalH
    if (options.maxWidth && options.maxWidth > 0 && naturalW > options.maxWidth) {
      const ratio = options.maxWidth / naturalW
      targetW = Math.round(options.maxWidth)
      targetH = Math.round(naturalH * ratio)
    }

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.')
    }

    if (options.targetFormat === 'jpeg') {
      ctx.fillStyle = options.backgroundColor ?? '#ffffff'
      ctx.fillRect(0, 0, targetW, targetH)
    }

    ctx.drawImage(img, 0, 0, targetW, targetH)

    const mime = MIME_BY_FORMAT[options.targetFormat]
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result)
          else reject(new Error(`Browser failed to encode ${options.targetFormat.toUpperCase()}.`))
        },
        mime,
        options.targetFormat === 'png' ? undefined : options.quality
      )
    })

    const durationMs = Math.max(1, Math.round(performance.now() - start))
    return {
      blob,
      url: URL.createObjectURL(blob),
      width: targetW,
      height: targetH,
      originalSize: file.size,
      convertedSize: blob.size,
      durationMs,
      outputName: replaceExtension(file.name, options.targetFormat),
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
