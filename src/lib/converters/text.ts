export type TextTransform =
  | 'base64-encode'
  | 'base64-decode'
  | 'url-encode'
  | 'url-decode'
  | 'hex-encode'
  | 'hex-decode'
  | 'jwt-decode'
  | 'markdown-to-html'
  | 'html-to-text'
  | 'sha256'
  | 'sha512'
  | 'camel-case'
  | 'snake-case'
  | 'kebab-case'

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

function decodeBase64(b64: string): string {
  const clean = b64.trim().replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(clean)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function encodeHex(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ')
}

function decodeHex(hex: string): string {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '')
  if (clean.length % 2 !== 0) throw new Error('Hex string must have an even number of nibbles.')
  const bytes = new Uint8Array(clean.length / 2)
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16)
  }
  return new TextDecoder().decode(bytes)
}

function decodeJwt(token: string): string {
  const parts = token.trim().split('.')
  if (parts.length < 2) throw new Error('Expected a JWT with header.payload.signature segments.')
  const header = JSON.parse(decodeBase64(parts[0])) as unknown
  const payload = JSON.parse(decodeBase64(parts[1])) as unknown
  return JSON.stringify({ header, payload, signaturePresent: Boolean(parts[2]) }, null, 2)
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function markdownToHtml(md: string): string {
  const lines = md.split(/\r?\n/)
  const out: string[] = []
  let inList = false

  const inline = (text: string): string =>
    escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      continue
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (h) {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      const level = h[1].length
      out.push(`<h${level}>${inline(h[2])}</h${level}>`)
      continue
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`  <li>${inline(trimmed.slice(2))}</li>`)
      continue
    }
    if (inList) {
      out.push('</ul>')
      inList = false
    }
    out.push(`<p>${inline(trimmed)}</p>`)
  }
  if (inList) out.push('</ul>')
  return out.join('\n')
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase())
}

async function digestHex(algo: 'SHA-256' | 'SHA-512', text: string): Promise<string> {
  const data = new TextEncoder().encode(text)
  const hash = await crypto.subtle.digest(algo, data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function transformText(input: string, mode: TextTransform): Promise<string> {
  if (!input) return ''
  switch (mode) {
    case 'base64-encode':
      return encodeBase64(input)
    case 'base64-decode':
      return decodeBase64(input)
    case 'url-encode':
      return encodeURIComponent(input)
    case 'url-decode':
      return decodeURIComponent(input)
    case 'hex-encode':
      return encodeHex(input)
    case 'hex-decode':
      return decodeHex(input)
    case 'jwt-decode':
      return decodeJwt(input)
    case 'markdown-to-html':
      return markdownToHtml(input)
    case 'html-to-text': {
      const doc = new DOMParser().parseFromString(input, 'text/html')
      return doc.body.textContent ?? ''
    }
    case 'sha256':
      return digestHex('SHA-256', input)
    case 'sha512':
      return digestHex('SHA-512', input)
    case 'camel-case': {
      const words = splitWords(input)
      return words.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join('')
    }
    case 'snake-case':
      return splitWords(input).join('_')
    case 'kebab-case':
      return splitWords(input).join('-')
  }
}
