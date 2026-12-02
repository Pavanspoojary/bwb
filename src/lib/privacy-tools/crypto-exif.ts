import type { JpegPdfPage } from '../id-tools/image-engine'

/* ----------------------------------------------------------- Checksums ---- */

export interface ChecksumResult {
  sha256: string
  sha384: string
  sha512: string
  sha1: string
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function computeChecksums(file: File): Promise<ChecksumResult> {
  const buffer = await file.arrayBuffer()
  const [s256, s384, s512, s1] = await Promise.all([
    crypto.subtle.digest('SHA-256', buffer),
    crypto.subtle.digest('SHA-384', buffer),
    crypto.subtle.digest('SHA-512', buffer),
    crypto.subtle.digest('SHA-1', buffer),
  ])
  return {
    sha256: toHex(s256),
    sha384: toHex(s384),
    sha512: toHex(s512),
    sha1: toHex(s1),
  }
}

/* ------------------------------------------------- AES-256-GCM File Vault --- */

const ENC_MAGIC = new Uint8Array([0x42, 0x57, 0x42, 0x45, 0x4e, 0x43, 0x31, 0x00]) // "BWBENC1\0"

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const raw = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 250_000, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function encryptFileWithPassword(file: File, password: string): Promise<Blob> {
  if (!password) throw new Error('Enter a password.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveAesKey(password, salt)

  const nameBytes = new TextEncoder().encode(file.name)
  const fileBytes = new Uint8Array(await file.arrayBuffer())
  const payload = new Uint8Array(2 + nameBytes.length + fileBytes.length)
  new DataView(payload.buffer).setUint16(0, nameBytes.length, false)
  payload.set(nameBytes, 2)
  payload.set(fileBytes, 2 + nameBytes.length)

  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, payload))
  const out = new Uint8Array(ENC_MAGIC.length + salt.length + iv.length + cipher.length)
  out.set(ENC_MAGIC, 0)
  out.set(salt, ENC_MAGIC.length)
  out.set(iv, ENC_MAGIC.length + salt.length)
  out.set(cipher, ENC_MAGIC.length + salt.length + iv.length)
  return new Blob([out], { type: 'application/octet-stream' })
}

export async function decryptFileWithPassword(
  file: File,
  password: string
): Promise<{ blob: Blob; filename: string }> {
  if (!password) throw new Error('Enter a password.')
  const buf = new Uint8Array(await file.arrayBuffer())
  if (buf.length < ENC_MAGIC.length + 28) throw new Error('Not a valid BWB encrypted file.')
  for (let i = 0; i < ENC_MAGIC.length; i++) {
    if (buf[i] !== ENC_MAGIC[i]) throw new Error('Unsupported or corrupted encrypted file.')
  }

  const salt = buf.subarray(ENC_MAGIC.length, ENC_MAGIC.length + 16)
  const iv = buf.subarray(ENC_MAGIC.length + 16, ENC_MAGIC.length + 28)
  const cipher = buf.subarray(ENC_MAGIC.length + 28)
  const key = await deriveAesKey(password, salt)

  let plainBuf: ArrayBuffer
  try {
    plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher)
  } catch {
    throw new Error('Incorrect password or corrupted file.')
  }

  const plain = new Uint8Array(plainBuf)
  const nameLen = new DataView(plain.buffer).getUint16(0, false)
  const filename = new TextDecoder().decode(plain.subarray(2, 2 + nameLen)) || 'decrypted-file'
  const fileBytes = plain.subarray(2 + nameLen)
  return { blob: new Blob([fileBytes]), filename }
}

/* ----------------------------------------------------- EXIF / PNG Parser --- */

export interface MetadataEntry {
  tag: string
  value: string
}

const EXIF_TAGS: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'Date / Time',
  0x013b: 'Artist',
  0x8298: 'Copyright',
  0x829a: 'Exposure Time',
  0x829d: 'F-Number',
  0x8827: 'ISO Speed',
  0x9003: 'Date Original',
  0x920a: 'Focal Length',
  0xa434: 'Lens Model',
}

function readAscii(view: DataView, offset: number, len: number): string {
  let out = ''
  for (let i = 0; i < len && offset + i < view.byteLength; i++) {
    const c = view.getUint8(offset + i)
    if (c === 0) break
    out += String.fromCharCode(c)
  }
  return out.trim()
}

function parseIfd(
  view: DataView,
  tiffStart: number,
  ifdOffset: number,
  le: boolean,
  out: MetadataEntry[]
): { exifOffset?: number; gpsOffset?: number } {
  const abs = tiffStart + ifdOffset
  if (abs + 2 > view.byteLength) return {}
  const count = view.getUint16(abs, le)
  let exifOffset: number | undefined
  let gpsOffset: number | undefined

  for (let i = 0; i < count; i++) {
    const entry = abs + 2 + i * 12
    if (entry + 12 > view.byteLength) break
    const tag = view.getUint16(entry, le)
    const type = view.getUint16(entry + 2, le)
    const num = view.getUint32(entry + 4, le)
    const valOffset = entry + 8

    if (tag === 0x8769) {
      exifOffset = view.getUint32(valOffset, le)
      continue
    }
    if (tag === 0x8825) {
      gpsOffset = view.getUint32(valOffset, le)
      continue
    }

    const label = EXIF_TAGS[tag]
    if (!label) continue

    if (type === 2) {
      const ptr = num <= 4 ? valOffset : tiffStart + view.getUint32(valOffset, le)
      const str = readAscii(view, ptr, num)
      if (str) out.push({ tag: label, value: str })
    } else if (type === 3 && num === 1) {
      out.push({ tag: label, value: String(view.getUint16(valOffset, le)) })
    } else if (type === 4 && num === 1) {
      out.push({ tag: label, value: String(view.getUint32(valOffset, le)) })
    } else if (type === 5 && num === 1) {
      const ptr = tiffStart + view.getUint32(valOffset, le)
      if (ptr + 8 <= view.byteLength) {
        const n = view.getUint32(ptr, le)
        const d = view.getUint32(ptr + 4, le)
        out.push({ tag: label, value: d ? (n / d).toFixed(2) : String(n) })
      }
    }
  }
  return { exifOffset, gpsOffset }
}

export async function inspectImageMetadata(file: File): Promise<MetadataEntry[]> {
  const buf = await file.arrayBuffer()
  const view = new DataView(buf)
  const entries: MetadataEntry[] = [
    { tag: 'File Name', value: file.name },
    { tag: 'MIME Type', value: file.type || 'unknown' },
    { tag: 'File Size', value: `${file.size.toLocaleString()} bytes` },
  ]

  // Check JPEG APP1 EXIF
  if (view.byteLength > 4 && view.getUint16(0, false) === 0xffd8) {
    let pos = 2
    while (pos + 4 < view.byteLength) {
      const marker = view.getUint16(pos, false)
      pos += 2
      if (marker === 0xffda || marker === 0xffd9) break
      const segLen = view.getUint16(pos, false)
      if (marker === 0xffe1 && pos + 8 < view.byteLength) {
        const header = readAscii(view, pos + 2, 4)
        if (header === 'Exif') {
          const tiffStart = pos + 8
          const le = view.getUint16(tiffStart, false) === 0x4949
          const firstIfd = view.getUint32(tiffStart + 4, le)
          const { exifOffset, gpsOffset } = parseIfd(view, tiffStart, firstIfd, le, entries)
          if (exifOffset) parseIfd(view, tiffStart, exifOffset, le, entries)
          if (gpsOffset) entries.push({ tag: 'GPS Metadata', value: 'Present (coordinates embedded)' })
        }
      }
      pos += segLen
    }
  }

  // Check PNG text chunks
  if (view.byteLength > 8 && view.getUint32(0, false) === 0x89504e47) {
    let pos = 8
    while (pos + 8 < view.byteLength) {
      const len = view.getUint32(pos, false)
      const type = readAscii(view, pos + 4, 4)
      if (type === 'tEXt' && pos + 8 + len <= view.byteLength) {
        const raw = readAscii(view, pos + 8, len)
        const parts = raw.split('\0')
        if (parts[0]) entries.push({ tag: `PNG ${parts[0]}`, value: parts[1] ?? '' })
      }
      if (type === 'IEND') break
      pos += 12 + len
    }
  }

  return entries
}

/* ------------------------------------------- PDF 1.4 RC4-128 Encryption --- */

function md5(bytes: Uint8Array): Uint8Array {
  const r = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]
  const k = new Uint32Array(64)
  for (let i = 0; i < 64; i++) k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0

  const bitLen = bytes.length * 8
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const dv = new DataView(padded.buffer)
  dv.setUint32(paddedLen - 8, bitLen >>> 0, true)
  dv.setUint32(paddedLen - 4, Math.floor(bitLen / 2 ** 32), true)

  let h0 = 0x67452301
  let h1 = 0xefcdab89
  let h2 = 0x98badcfe
  let h3 = 0x10325476

  for (let off = 0; off < paddedLen; off += 64) {
    const w = new Uint32Array(16)
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, true)
    let a = h0, b = h1, c = h2, d = h3
    for (let i = 0; i < 64; i++) {
      let f = 0, g = 0
      if (i < 16) { f = (b & c) | (~b & d); g = i }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16 }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16 }
      else { f = c ^ (b | ~d); g = (7 * i) % 16 }
      const temp = d
      d = c
      c = b
      const sum = (a + f + k[i] + w[g]) >>> 0
      b = (b + ((sum << r[i]) | (sum >>> (32 - r[i])))) >>> 0
      a = temp
    }
    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
  }

  const out = new Uint8Array(16)
  const outView = new DataView(out.buffer)
  outView.setUint32(0, h0, true)
  outView.setUint32(4, h1, true)
  outView.setUint32(8, h2, true)
  outView.setUint32(12, h3, true)
  return out
}

function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const s = new Uint8Array(256)
  for (let i = 0; i < 256; i++) s[i] = i
  let j = 0
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 0xff
    const tmp = s[i]
    s[i] = s[j]
    s[j] = tmp
  }
  const out = new Uint8Array(data.length)
  let x = 0
  let y = 0
  for (let i = 0; i < data.length; i++) {
    x = (x + 1) & 0xff
    y = (y + s[x]) & 0xff
    const tmp = s[x]
    s[x] = s[y]
    s[y] = tmp
    out[i] = data[i] ^ s[(s[x] + s[y]) & 0xff]
  }
  return out
}

const PDF_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
])

function padPdfPassword(pw: string): Uint8Array {
  const bytes = new TextEncoder().encode(pw)
  const out = new Uint8Array(32)
  const copyLen = Math.min(32, bytes.length)
  out.set(bytes.subarray(0, copyLen), 0)
  if (copyLen < 32) out.set(PDF_PADDING.subarray(0, 32 - copyLen), copyLen)
  return out
}

export function buildEncryptedJpegPdf(pages: JpegPdfPage[], userPassword: string): Blob {
  const docId = crypto.getRandomValues(new Uint8Array(16))
  const perms = -4 // allow print/copy once unlocked
  const ownerPadded = padPdfPassword(userPassword)
  const userPadded = padPdfPassword(userPassword)

  // Compute O entry (Rev 3)
  let oKey = md5(ownerPadded)
  for (let i = 0; i < 50; i++) oKey = md5(oKey)
  let oVal = rc4(oKey, userPadded)
  for (let i = 1; i <= 19; i++) {
    const k = new Uint8Array(16)
    for (let j = 0; j < 16; j++) k[j] = oKey[j] ^ i
    oVal = rc4(k, oVal)
  }

  // Compute file encryption key (Rev 3)
  const keyInput = new Uint8Array(32 + 32 + 4 + 16)
  keyInput.set(userPadded, 0)
  keyInput.set(oVal, 32)
  new DataView(keyInput.buffer).setInt32(64, perms, true)
  keyInput.set(docId, 68)
  let fileKey = md5(keyInput)
  for (let i = 0; i < 50; i++) fileKey = md5(fileKey)

  // Compute U entry (Rev 3)
  const uInput = new Uint8Array(32 + 16)
  uInput.set(PDF_PADDING, 0)
  uInput.set(docId, 32)
  let uVal = rc4(fileKey, md5(uInput))
  for (let i = 1; i <= 19; i++) {
    const k = new Uint8Array(16)
    for (let j = 0; j < 16; j++) k[j] = fileKey[j] ^ i
    uVal = rc4(k, uVal)
  }
  const uFull = new Uint8Array(32)
  uFull.set(uVal, 0)

  const objKey = (objNum: number) => {
    const inBuf = new Uint8Array(fileKey.length + 5)
    inBuf.set(fileKey, 0)
    inBuf[fileKey.length] = objNum & 0xff
    inBuf[fileKey.length + 1] = (objNum >> 8) & 0xff
    inBuf[fileKey.length + 2] = (objNum >> 16) & 0xff
    return md5(inBuf)
  }

  const hex = (b: Uint8Array) =>
    Array.from(b)
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')

  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  let offset = 0
  const pushStr = (s: string) => {
    const b = enc.encode(s)
    chunks.push(b)
    offset += b.length
  }
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b)
    offset += b.length
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')

  const offsets: number[] = [0]
  const pageIds: number[] = []
  const pageEntries: { pageId: number; contentId: number; imgId: number; page: JpegPdfPage }[] = []
  let nextId = 4 // 1=Catalog, 2=Pages, 3=Encrypt
  for (const page of pages) {
    const imgId = nextId++
    const contentId = nextId++
    const pageId = nextId++
    pageIds.push(pageId)
    pageEntries.push({ pageId, contentId, imgId, page })
  }

  offsets[1] = offset
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  offsets[2] = offset
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>\nendobj\n`)

  offsets[3] = offset
  pushStr(
    `3 0 obj\n<< /Filter /Standard /V 2 /R 3 /Length 128 /P ${perms} /O <${hex(oVal)}> /U <${hex(uFull)}> >>\nendobj\n`
  )

  for (const entry of pageEntries) {
    const { pageId, contentId, imgId, page } = entry
    const wPt = page.pageWidthPt.toFixed(2)
    const hPt = page.pageHeightPt.toFixed(2)

    const encImg = rc4(objKey(imgId), page.jpegBytes)
    offsets[imgId] = offset
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${encImg.length} >>\nstream\n`
    )
    pushBytes(encImg)
    pushStr('\nendstream\nendobj\n')

    const contentPlain = enc.encode(`q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`)
    const encContent = rc4(objKey(contentId), contentPlain)
    offsets[contentId] = offset
    pushStr(`${contentId} 0 obj\n<< /Length ${encContent.length} >>\nstream\n`)
    pushBytes(encContent)
    pushStr('\nendstream\nendobj\n')

    offsets[pageId] = offset
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    )
  }

  const xrefOffset = offset
  pushStr(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  const idHex = hex(docId)
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R /Encrypt 3 0 R /ID [<${idHex}> <${idHex}>] >>\nstartxref\n${xrefOffset}\n%%EOF`
  )

  const total = chunks.reduce((acc, c) => acc + c.length, 0)
  const merged = new Uint8Array(total)
  let pos = 0
  for (const c of chunks) {
    merged.set(c, pos)
    pos += c.length
  }
  return new Blob([merged], { type: 'application/pdf' })
}
