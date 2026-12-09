import wasmUrl from 'libarchive-wasm/dist/libarchive.wasm?url'
import { readExtendedArchive } from './extended-archive'
import { convertArchiveEntries, type ArchiveTarget } from './archive'

self.onmessage = async ({ data }: MessageEvent<{ buffer: ArrayBuffer; target: ArchiveTarget }>) => {
  try {
    const entries = await readExtendedArchive(data.buffer, { locateFile: () => wasmUrl })
    const output = await convertArchiveEntries(entries, data.target)
    self.postMessage({ output })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Archive conversion failed.' })
  }
}
