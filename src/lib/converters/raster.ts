import { AlphaAction, CompressionMethod, ImageMagick, MagickColors, MagickReadSettings, ResourceLimits, initializeImageMagick, type MagickFormat } from '@imagemagick/magick-wasm'
import type { ImageOutput, RasterFormat } from './file-formats'

export interface RasterRequest {
  buffer: ArrayBuffer
  source: RasterFormat
  target: ImageOutput
  quality: number
  maxWidth?: number
}

export async function initRaster(wasm: string | Uint8Array) {
  await initializeImageMagick(wasm)
  ResourceLimits.memory = 384n * 1024n * 1024n
  ResourceLimits.disk = 0n
  ResourceLimits.width = ResourceLimits.height = 12_000n
  ResourceLimits.listLength = 256n
}

export function encodeRaster({ buffer, source, target, quality, maxWidth }: RasterRequest) {
  const settings = new MagickReadSettings()
  settings.format = source.toUpperCase() as MagickFormat
  settings.frameIndex = 0
  settings.frameCount = 1

  return ImageMagick.read(new Uint8Array(buffer), settings, (image) => {
    image.autoOrient()
    if (maxWidth && image.width > maxWidth) {
      image.resize(maxWidth, Math.max(1, Math.round(image.height * maxWidth / image.width)))
    }
    if (target === 'tga') {
      image.depth = 8
      image.settings.compression = CompressionMethod.NoCompression
    }
    if (target === 'jpeg') {
      image.backgroundColor = MagickColors.White
      image.alpha(AlphaAction.Remove)
    }
    if (target === 'jpeg' || target === 'webp' || target === 'avif') image.quality = quality
    return image.write(target.toUpperCase() as MagickFormat, (data) => Uint8Array.from(data).buffer)
  })
}
