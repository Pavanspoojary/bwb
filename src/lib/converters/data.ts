export type DataFormat = 'json' | 'csv' | 'tsv' | 'yaml' | 'xml' | 'env'

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

function isPlainObject(v: JsonValue): v is { [key: string]: JsonValue } {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function parseScalar(raw: string): JsonValue {
  const s = raw.trim()
  if (s === '' || s === 'null' || s === '~') return null
  if (s === 'true') return true
  if (s === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s)
    if (Number.isFinite(n)) return n
  }
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  return s
}

function parseDelimited(input: string, delimiter: string): JsonValue[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    const next = input[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(cell)
      cell = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      i++
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ''))
  if (nonEmpty.length === 0) return []
  const headers = nonEmpty[0].map((h, idx) => h.trim() || `col_${idx + 1}`)
  return nonEmpty.slice(1).map((r) => {
    const obj: { [key: string]: JsonValue } = Object.create(null)
    headers.forEach((h, idx) => {
      obj[h] = parseScalar(r[idx] ?? '')
    })
    return obj
  })
}

function parseYaml(input: string): JsonValue {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+#.*$/, ''))
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('#'))

  if (lines.length === 0) return {}

  const parseBlock = (startIdx: number, baseIndent: number): [JsonValue, number] => {
    const first = lines[startIdx]
    const isArray = first.trimStart().startsWith('- ')

    if (isArray) {
      const arr: JsonValue[] = []
      let i = startIdx
      while (i < lines.length) {
        const line = lines[i]
        const indent = line.search(/\S/)
        if (indent < baseIndent) break
        if (!line.trimStart().startsWith('- ')) break
        const rest = line.trimStart().slice(2)
        if (rest.includes(': ') || rest.endsWith(':')) {
          const colonIdx = rest.indexOf(':')
          const key = rest.slice(0, colonIdx).trim()
          const valRaw = rest.slice(colonIdx + 1).trim()
          const item: { [key: string]: JsonValue } = Object.create(null)
          if (valRaw) {
            item[key] = parseScalar(valRaw)
            i++
          } else {
            const [nested, nextI] = parseBlock(i + 1, indent + 2)
            item[key] = nested
            i = nextI
          }
          while (i < lines.length) {
            const nextLine = lines[i]
            const nextIndent = nextLine.search(/\S/)
            if (nextIndent <= indent || nextLine.trimStart().startsWith('- ')) break
            const cIdx = nextLine.indexOf(':')
            if (cIdx === -1) break
            const k = nextLine.slice(0, cIdx).trim()
            const v = nextLine.slice(cIdx + 1).trim()
            if (v) {
              item[k] = parseScalar(v)
              i++
            } else {
              const [nested, nextI] = parseBlock(i + 1, nextIndent + 2)
              item[k] = nested
              i = nextI
            }
          }
          arr.push(item)
        } else {
          arr.push(parseScalar(rest))
          i++
        }
      }
      return [arr, i]
    }

    const obj: { [key: string]: JsonValue } = Object.create(null)
    let i = startIdx
    while (i < lines.length) {
      const line = lines[i]
      const indent = line.search(/\S/)
      if (indent < baseIndent) break
      if (line.trimStart().startsWith('- ')) break
      const colonIdx = line.indexOf(':')
      if (colonIdx === -1) {
        i++
        continue
      }
      const key = line.slice(0, colonIdx).trim()
      const valRaw = line.slice(colonIdx + 1).trim()
      if (valRaw) {
        obj[key] = parseScalar(valRaw)
        i++
      } else if (i + 1 < lines.length && lines[i + 1].search(/\S/) > indent) {
        const [nested, nextI] = parseBlock(i + 1, lines[i + 1].search(/\S/))
        obj[key] = nested
        i = nextI
      } else {
        obj[key] = null
        i++
      }
    }
    return [obj, i]
  }

  const [parsed] = parseBlock(0, lines[0].search(/\S/))
  return parsed
}

function parseXmlNode(el: Element): JsonValue {
  const children = Array.from(el.children)
  if (children.length === 0) {
    return parseScalar(el.textContent ?? '')
  }
  const result: { [key: string]: JsonValue } = Object.create(null)
  for (const child of children) {
    const val = parseXmlNode(child)
    const existing = result[child.tagName]
    if (existing !== undefined) {
      if (Array.isArray(existing)) existing.push(val)
      else result[child.tagName] = [existing, val]
    } else {
      result[child.tagName] = val
    }
  }
  return result
}

function parseXml(input: string): JsonValue {
  const doc = new DOMParser().parseFromString(input, 'application/xml')
  const parserError = doc.querySelector('parsererror')
  if (parserError) {
    throw new Error('Invalid XML syntax.')
  }
  return { [doc.documentElement.tagName]: parseXmlNode(doc.documentElement) }
}

function parseEnv(input: string): JsonValue {
  const obj: { [key: string]: JsonValue } = Object.create(null)
  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    const val = line.slice(eq + 1).trim()
    obj[key] = parseScalar(val)
  }
  return obj
}

function toYaml(value: JsonValue, indent = 0): string {
  const pad = '  '.repeat(indent)
  if (value === null) return 'null'
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  if (typeof value === 'string') {
    if (value === '' || /[:#\n"']/.test(value)) return JSON.stringify(value)
    return value
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value
      .map((item) => {
        if (isPlainObject(item)) {
          const entries = Object.entries(item)
          if (entries.length === 0) return `${pad}- {}`
          const [firstKey, firstVal] = entries[0]
          const head = isPlainObject(firstVal) || Array.isArray(firstVal)
            ? `${pad}- ${firstKey}:\n${toYaml(firstVal, indent + 2)}`
            : `${pad}- ${firstKey}: ${toYaml(firstVal, indent + 2)}`
          const tail = entries
            .slice(1)
            .map(([k, v]) =>
              isPlainObject(v) || Array.isArray(v)
                ? `${pad}  ${k}:\n${toYaml(v, indent + 2)}`
                : `${pad}  ${k}: ${toYaml(v, indent + 2)}`
            )
          return [head, ...tail].join('\n')
        }
        return `${pad}- ${toYaml(item, indent + 1)}`
      })
      .join('\n')
  }
  const entries = Object.entries(value)
  if (entries.length === 0) return '{}'
  return entries
    .map(([k, v]) =>
      isPlainObject(v) || Array.isArray(v)
        ? `${pad}${k}:\n${toYaml(v, indent + 1)}`
        : `${pad}${k}: ${toYaml(v, indent + 1)}`
    )
    .join('\n')
}

function toDelimited(value: JsonValue, delimiter: string): string {
  const rows = Array.isArray(value) ? value : [value]
  const objects = rows.map((r) => (isPlainObject(r) ? r : { value: r }))
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))))
  if (headers.length === 0) return ''

  const escapeCell = (v: JsonValue): string => {
    const raw = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
    if (raw.includes(delimiter) || raw.includes('"') || raw.includes('\n')) {
      return `"${raw.replace(/"/g, '""')}"`
    }
    return raw
  }

  const lines = [
    headers.map(escapeCell).join(delimiter),
    ...objects.map((o) => headers.map((h) => escapeCell(o[h] ?? null)).join(delimiter)),
  ]
  return lines.join('\n')
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function toXml(value: JsonValue, tag = 'root', indent = 0): string {
  const pad = '  '.repeat(indent)
  tag = tag.replace(/[^a-zA-Z0-9_.-]/g, '_') || 'item'
  if (!/^[a-zA-Z_]/.test(tag)) tag = `_${tag}`
  if (Array.isArray(value)) {
    if (value.length === 0) return `${pad}<${tag} />`
    const inner = value.map((item) => toXml(item, 'item', indent + 1)).join('\n')
    return `${pad}<${tag}>\n${inner}\n${pad}</${tag}>`
  }
  if (isPlainObject(value)) {
    const entries = Object.entries(value)
    if (entries.length === 0) return `${pad}<${tag} />`
    const inner = entries
      .map(([k, v]) => toXml(v, k, indent + 1))
      .join('\n')
    return `${pad}<${tag}>\n${inner}\n${pad}</${tag}>`
  }
  return `${pad}<${tag}>${escapeXml(value === null ? '' : String(value))}</${tag}>`
}

function toEnv(value: JsonValue, prefix = ''): string {
  if (isPlainObject(value)) {
    return Object.entries(value)
      .map(([k, v]) => {
        const key = `${prefix}${k}`.toUpperCase().replace(/[^A-Z0-9_]/g, '_')
        if (isPlainObject(v)) return toEnv(v, `${key}_`)
        const raw = v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
        const formatted = /\s/.test(raw) ? JSON.stringify(raw) : raw
        return `${key}=${formatted}`
      })
      .join('\n')
  }
  if (Array.isArray(value)) {
    return value.map((v, i) => `ITEM_${i}=${JSON.stringify(v)}`).join('\n')
  }
  return `VALUE=${String(value ?? '')}`
}

export function convertData(
  input: string,
  from: DataFormat,
  to: DataFormat,
  pretty = true
): string {
  if (!input.trim()) return ''

  let parsed: JsonValue
  switch (from) {
    case 'json':
      parsed = JSON.parse(input) as JsonValue
      break
    case 'csv':
      parsed = parseDelimited(input, ',')
      break
    case 'tsv':
      parsed = parseDelimited(input, '\t')
      break
    case 'yaml':
      parsed = parseYaml(input)
      break
    case 'xml':
      parsed = parseXml(input)
      break
    case 'env':
      parsed = parseEnv(input)
      break
  }

  switch (to) {
    case 'json':
      return JSON.stringify(parsed, null, pretty ? 2 : undefined)
    case 'csv':
      return toDelimited(parsed, ',')
    case 'tsv':
      return toDelimited(parsed, '\t')
    case 'yaml':
      return toYaml(parsed)
    case 'xml': {
      const rootEntries = isPlainObject(parsed) ? Object.entries(parsed) : null
      if (rootEntries && rootEntries.length === 1) {
        return `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(rootEntries[0][1], rootEntries[0][0])}`
      }
      return `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(parsed, 'data')}`
    }
    case 'env':
      return toEnv(parsed)
  }
}
