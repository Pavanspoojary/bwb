import { ArchiveReader, libarchiveWasm } from 'libarchive-wasm'
import type { ZipEntry } from './zip.ts'

export async function readExtendedArchive(buffer: ArrayBuffer, wasm: { locateFile: () => string } | { wasmBinary: Uint8Array }) {
  const archive = await libarchiveWasm(wasm)
  const reader = new ArchiveReader(archive, new Int8Array(buffer))
  const entries: ZipEntry[] = []
  let bytes = 0
  let count = 0
  try {
    for (const entry of reader.entries()) {
      if (++count > 20_000) throw new Error('This archive has more than 20,000 entries.')
      if (entry.isEncrypted()) throw new Error('This archive requires a password.')
      // Do not materialize links or devices when repackaging archives.
      if (entry.getFiletype() !== 'File' || entry.getHardlinkTarget()) continue
      const name = entry.getPathname()
      if (name === '/' || name === '//' || /^__\.SYMDEF(?: SORTED)?$/.test(name)) continue
      const size = entry.getSize()
      bytes += size
      if (!Number.isSafeInteger(size) || size < 0 || bytes > 256 * 1024 * 1024) {
        throw new Error('The unpacked archive exceeds the 256 MB browser limit.')
      }
      const data = entry.readData() ?? new Int8Array(0)
      if (data.length !== size) throw new Error(`Could not fully read ${name}.`)
      entries.push({ name, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) })
    }
  } finally {
    reader.free()
  }
  if (entries.length === 0) throw new Error('No readable files were found in this archive.')
  return entries
}
