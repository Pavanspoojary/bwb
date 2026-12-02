import wasmUrl from '@imagemagick/magick-wasm/magick.wasm?url'
import { encodeRaster, initRaster, type RasterRequest } from './raster'

self.onmessage = async ({ data }: MessageEvent<RasterRequest>) => {
  try {
    const response = await fetch(wasmUrl)
    if (!response.ok) throw new Error('Image engine unavailable')
    await initRaster(new Uint8Array(await response.arrayBuffer()))
  } catch {
    self.postMessage({ error: 'The image engine could not load.' })
    return
  }
  try {
    const output = encodeRaster(data)
    self.postMessage({ output }, { transfer: [output] })
  } catch {
    self.postMessage({ error: 'The image could not be decoded or saved in the selected format.' })
  }
}
