/**
 * A very small ZIP reader/writer built on the platform's own compression
 * streams. No dependencies, nothing leaves the tab.
 *
 * Only the pieces we need: stored and deflated entries, no ZIP64, no encryption.
 * That covers DOCX/ODT/EPUB/APK/CBZ and ordinary .zip files, which is the point.
 */

export interface ZipEntry {
  name: string
  data: Uint8Array
  /** Store without deflating. Required by the ODF mimetype entry. */
  store?: boolean
}

const LOCAL = 0x04034b50
const CENTRAL = 0x02014b50
const END = 0x06054b50

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(data: Uint8Array) {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** Blob parts need a plain ArrayBuffer view; document streams may hand us views. */
export function bufferOf(data: Uint8Array): ArrayBuffer {
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
}

async function inflate(data: Uint8Array) {
  const stream = new Blob([bufferOf(data)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function deflate(data: Uint8Array) {
  const stream = new Blob([bufferOf(data)]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

function readU16(view: DataView, offset: number) {
  return view.getUint16(offset, true)
}

function readU32(view: DataView, offset: number) {
  return view.getUint32(offset, true)
}

/** Returns every readable entry. Directory markers are skipped. */
export async function readZip(buffer: ArrayBuffer): Promise<ZipEntry[]> {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)

  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (readU32(view, i) === END) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('This file is not a readable ZIP archive.')

  const count = readU16(view, eocd + 10)
  const directoryOffset = readU32(view, eocd + 16)
  if (count > 20_000) throw new Error('This archive has too many entries for the browser.')

  const decoder = new TextDecoder()
  const entries: ZipEntry[] = []
  let offset = directoryOffset

  for (let i = 0; i < count; i++) {
    if (offset + 46 > bytes.length || readU32(view, offset) !== CENTRAL) break
    const flags = readU16(view, offset + 8)
    const method = readU16(view, offset + 10)
    const compressedSize = readU32(view, offset + 20)
    const nameLength = readU16(view, offset + 28)
    const extraLength = readU16(view, offset + 30)
    const commentLength = readU16(view, offset + 32)
    const localOffset = readU32(view, offset + 42)
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength))
    offset += 46 + nameLength + extraLength + commentLength

    if (name.endsWith('/') || flags & 1) continue
    if (localOffset + 30 > bytes.length || readU32(view, localOffset) !== LOCAL) continue

    const localNameLength = readU16(view, localOffset + 26)
    const localExtraLength = readU16(view, localOffset + 28)
    const start = localOffset + 30 + localNameLength + localExtraLength
    const raw = bytes.subarray(start, start + compressedSize)
    if (raw.length === 0 && compressedSize > 0) continue

    if (method === 0) entries.push({ name, data: raw.slice() })
    else if (method === 8) entries.push({ name, data: await inflate(raw) })
  }

  if (!entries.length) throw new Error('No readable files were found in this archive.')
  return entries
}

/** Build a ZIP. Paths with a trailing slash become directory entries. */
export async function writeZip(entries: ZipEntry[]): Promise<Blob> {
  const encoder = new TextEncoder()
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0

  for (const entry of entries) {
    const name = encoder.encode(entry.name)
    const data = entry.data
    const compressed = !entry.store && data.length > 128 ? await deflate(data) : data
    const method = compressed.length < data.length ? 8 : 0
    const body = method === 8 ? compressed : data

    const local = new Uint8Array(30 + name.length)
    const localView = new DataView(local.buffer)
    localView.setUint32(0, LOCAL, true)
    localView.setUint16(4, 20, true)
    localView.setUint16(6, 0x0800, true)
    localView.setUint16(8, method, true)
    localView.setUint32(14, crc32(data), true)
    localView.setUint32(18, body.length, true)
    localView.setUint32(22, data.length, true)
    localView.setUint16(26, name.length, true)
    local.set(name, 30)

    const central = new Uint8Array(46 + name.length)
    const centralView = new DataView(central.buffer)
    centralView.setUint32(0, CENTRAL, true)
    centralView.setUint16(4, 20, true)
    centralView.setUint16(6, 20, true)
    centralView.setUint16(8, 0x0800, true)
    centralView.setUint16(10, method, true)
    centralView.setUint32(16, crc32(data), true)
    centralView.setUint32(20, body.length, true)
    centralView.setUint32(24, data.length, true)
    centralView.setUint16(28, name.length, true)
    centralView.setUint32(42, offset, true)
    central.set(name, 46)

    locals.push(local, body)
    centrals.push(central)
    offset += local.length + body.length
  }

  const directorySize = centrals.reduce((size, part) => size + part.length, 0)
  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  endView.setUint32(0, END, true)
  endView.setUint16(8, entries.length, true)
  endView.setUint16(10, entries.length, true)
  endView.setUint32(12, directorySize, true)
  endView.setUint32(16, offset, true)

  return new Blob([...locals, ...centrals, end].map(bufferOf), { type: 'application/zip' })
}
