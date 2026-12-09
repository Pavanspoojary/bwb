import { EXTENDED_ARCHIVE_INPUTS } from './file-formats.ts'
import { bufferOf, readBoundedBytes, readZip, writeZip, type ZipEntry } from './zip.ts'

export type ArchiveTarget = 'zip' | 'tar' | 'tgz' | 'gz' | 'txt'

const MIME: Record<ArchiveTarget, string> = {
  zip: 'application/zip',
  tar: 'application/x-tar',
  tgz: 'application/gzip',
  gz: 'application/gzip',
  txt: 'text/plain;charset=utf-8',
}

async function transform(data: ArrayBuffer, stream: CompressionStream | DecompressionStream) {
  const piped = new Blob([data]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(piped).arrayBuffer())
}

const gunzip = (data: ArrayBuffer) => readBoundedBytes(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')), 256 * 1024 * 1024)
const gzip = (data: ArrayBuffer) => transform(data, new CompressionStream('gzip'))

function tarString(bytes: Uint8Array, start: number, length: number) {
  let end = start
  while (end < start + length && bytes[end] !== 0) end++
  return new TextDecoder().decode(bytes.subarray(start, end))
}

function tarNumber(bytes: Uint8Array, start: number, length: number) {
  const raw = tarString(bytes, start, length).trim()
  if (!raw) return 0
  if (/^[0-7]+$/.test(raw)) return parseInt(raw, 8)
  return Number(raw) || 0
}

export function readTar(buffer: ArrayBuffer): ZipEntry[] {
  const bytes = new Uint8Array(buffer)
  const entries: ZipEntry[] = []
  let offset = 0

  while (offset + 512 <= bytes.length) {
    const name = tarString(bytes, offset, 100)
    if (!name) break
    const size = tarNumber(bytes, offset + 124, 12)
    if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset - 512) {
      throw new Error('This TAR entry is truncated or invalid.')
    }
    const type = bytes[offset + 156]
    const prefix = tarString(bytes, offset + 345, 155)
    const dataStart = offset + 512
    offset = dataStart + Math.ceil(size / 512) * 512

    if (type === 0 || type === 48) {
      const path = prefix ? `${prefix}/${name}` : name
      entries.push({ name: path.replace(/^\.\//, ''), data: bytes.subarray(dataStart, dataStart + size) })
    }
    if (entries.length > 20_000) throw new Error('This archive has too many entries for the browser.')
  }

  if (!entries.length) throw new Error('No readable files were found in this TAR archive.')
  return entries
}

function octal(value: number, length: number) {
  return value.toString(8).padStart(length - 1, '0') + '\0'
}

export function writeTar(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []

  for (const entry of entries) {
    let name = encoder.encode(entry.name)
    let prefix: Uint8Array | undefined
    if (name.length > 100) {
      for (let slash = entry.name.lastIndexOf('/'); slash > 0; slash = entry.name.lastIndexOf('/', slash - 1)) {
        const head = encoder.encode(entry.name.slice(0, slash))
        const tail = encoder.encode(entry.name.slice(slash + 1))
        if (head.length <= 155 && tail.length <= 100) {
          prefix = head
          name = tail
          break
        }
      }
    }
    if (name.length > 100) throw new Error(`TAR cannot store this path: ${entry.name}`)
    const header = new Uint8Array(512)
    header.set(name, 0)
    if (prefix) header.set(prefix, 345)
    header.set(encoder.encode(octal(0o644, 8)), 100)
    header.set(encoder.encode(octal(0, 8)), 108)
    header.set(encoder.encode(octal(0, 8)), 116)
    header.set(encoder.encode(octal(entry.data.length, 12)), 124)
    header.set(encoder.encode(octal(Math.floor(Date.now() / 1000), 12)), 136)
    header.fill(32, 148, 156)
    header[156] = 48
    header.set(encoder.encode('ustar\0'), 257)
    header.set(encoder.encode('00'), 263)
    let checksum = 0
    for (let i = 0; i < 512; i++) checksum += header[i]
    header.set(encoder.encode(checksum.toString(8).padStart(6, '0') + '\0 '), 148)

    parts.push(header, entry.data)
    const padding = (512 - (entry.data.length % 512)) % 512
    if (padding) parts.push(new Uint8Array(padding))
  }

  parts.push(new Uint8Array(1024))
  return new Blob(parts.map(bufferOf), { type: 'application/x-tar' })
}

const ZIP_FAMILY = new Set([
  'zip', 'jar', 'war', 'ear', 'apk', 'xapk', 'apks', 'ipa', 'aab', 'xpi', 'crx',
  'whl', 'egg', 'nupkg', 'vsix', 'kmz', '3mf', 'cbz', 'docx', 'xlsx',
  'pptx', 'odt', 'ods', 'odp', 'epub',
])

function baseName(name: string) {
  return name.replace(/^.*[\\/]/, '') || 'archive'
}

export async function readArchiveEntries(file: File, source: string): Promise<ZipEntry[]> {
  const buffer = await file.arrayBuffer()

  if (ZIP_FAMILY.has(source)) {
    let bytes = buffer
    // Chrome/Firefox extensions wrap the ZIP in a 12–16 byte signature block.
    if (source === 'crx' && new TextDecoder().decode(new Uint8Array(bytes, 0, 4)) === 'Cr24') {
      const version = new DataView(bytes).getUint32(4, true)
      const headerLength = version === 2 ? 16 : 12 + new DataView(bytes).getUint32(8, true)
      bytes = bytes.slice(headerLength)
    }
    return readZip(bytes)
  }

  if (source === 'gz' || source === 'gzip' || source === 'tgz') {
    const inner = await gunzip(buffer)
    const stripped = file.name.replace(/\.(gz|gzip|tgz)$/i, '')
    if (/\.tar$/i.test(stripped) || source === 'tgz') return readTar(inner.buffer as ArrayBuffer)
    return [{ name: baseName(stripped) || 'payload', data: inner }]
  }

  if (source === 'tar' || source === 'cbt') return readTar(buffer)
  throw new Error(`Reading .${source} archives is not supported in the browser yet.`)
}

export async function convertArchive(file: File, source: string, target: ArchiveTarget) {
  if ((EXTENDED_ARCHIVE_INPUTS as readonly string[]).includes(source)) {
    const buffer = await file.arrayBuffer()
    const worker = new Worker(new URL('./archive.worker.ts', import.meta.url), { type: 'module' })
    try {
      return await new Promise<Blob>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Archive conversion timed out.')), 90_000)
        worker.onerror = () => {
          clearTimeout(timer)
          reject(new Error('The archive engine could not load.'))
        }
        worker.onmessage = ({ data }: MessageEvent<{ output?: Blob; error?: string }>) => {
          clearTimeout(timer)
          if (data.output) resolve(data.output)
          else reject(new Error(data.error || 'Archive conversion failed.'))
        }
        worker.postMessage({ buffer, target }, [buffer])
      })
    } finally {
      worker.terminate()
    }
  }
  return convertArchiveEntries(await readArchiveEntries(file, source), target)
}

export async function convertArchiveEntries(entries: ZipEntry[], target: ArchiveTarget) {
  if (target === 'txt') {
    const listing = entries
      .map((entry) => `${entry.data.length.toLocaleString('en-US').padStart(12)}  ${entry.name}`)
      .join('\n')
    return new Blob([listing], { type: MIME.txt })
  }

  const paths = new Set<string>()
  entries = entries.map(({ name, data }) => {
    const path = name.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
    if (!path || /^(?:[/]|[a-z]:)/i.test(path) || path.includes('\0') || path.split('/').includes('..')) {
      throw new Error(`Unsafe archive path: ${name}`)
    }
    if (paths.has(path)) throw new Error(`Duplicate archive path: ${path}`)
    paths.add(path)
    return { name: path, data }
  })

  if (target === 'zip') return writeZip(entries)
  if (target === 'tar') return writeTar(entries)
  if (target === 'gz' && entries.length === 1) {
    return new Blob([await gzip(entries[0].data.slice().buffer as ArrayBuffer)], { type: MIME.gz })
  }
  const tar = await writeTar(entries).arrayBuffer()
  return new Blob([await gzip(tar)], { type: MIME[target] })
}
