export type DataFormat =
  | 'json' | 'json5' | 'jsonc' | 'csv' | 'tsv' | 'yaml' | 'xml' | 'env'
  | 'toml' | 'ini' | 'properties' | 'ndjson' | 'sql' | 'md' | 'html'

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

/** JSON5/JSONC comments, trailing commas, single quotes and bare keys. */
function normalizeJson5(input: string) {
  let text = ''
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    const next = input[i + 1]
    if (ch === '/' && next === '/') {
      while (i < input.length && input[i] !== '\n') i++
      text += '\n'
    } else if (ch === '/' && next === '*') {
      i += 2
      while (i < input.length && !(input[i] === '*' && input[i + 1] === '/')) i++
      i++
    } else if (ch === '"' || ch === "'") {
      const quote = ch
      text += '"'
      i++
      for (; i < input.length; i++) {
        const c = input[i]
        if (c === '\\') {
          const esc = input[i + 1] ?? ''
          if (esc === quote) text += quote === '"' ? '\\"' : "'"
          else if (esc === '"') text += '\\"'
          else text += `\\${esc}`
          i++
        } else if (c === quote) {
          text += '"'
          break
        } else if (c === '"') {
          text += '\\"'
        } else {
          text += c
        }
      }
    } else {
      text += ch
    }
  }

  // Remove trailing commas and quote bare keys, skipping string bodies.
  const out: string[] = []
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"') {
      out.push(ch)
      for (i++; i < text.length; i++) {
        out.push(text[i])
        if (text[i] === '\\') out.push(text[++i] ?? '')
        else if (text[i] === '"') break
      }
      continue
    }
    if (ch === ',') {
      let j = i + 1
      while (/\s/.test(text[j] ?? '')) j++
      if (text[j] === '}' || text[j] === ']') continue
    }
    if (ch === '{' || ch === ',') {
      let j = i + 1
      while (/\s/.test(text[j] ?? '')) j++
      const match = /^[A-Za-z_$][\w$]*/.exec(text.slice(j))
      if (match) {
        let k = j + match[0].length
        while (/\s/.test(text[k] ?? '')) k++
        if (text[k] === ':') {
          out.push(ch, text.slice(i + 1, j), `"${match[0]}"`)
          i = k - 1
          continue
        }
      }
    }
    out.push(ch)
  }
  return out.join('')
}

function parseProperties(input: string): JsonValue {
  const obj: { [key: string]: JsonValue } = Object.create(null)
  const lines = input.replace(/\\\r?\n\s*/g, '').split(/\r?\n/)
  const unescape = (s: string) => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, esc: string) =>
    esc.startsWith('u') ? String.fromCharCode(parseInt(esc.slice(1), 16))
      : ({ n: '\n', r: '\r', t: '\t', f: '\f' }[esc] ?? esc)
  )

  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('!')) continue
    const match = line.match(/^([^=:\s]+)\s*[=:]?\s*(.*)$/)
    if (!match) continue
    obj[unescape(match[1])] = parseScalar(unescape(match[2]))
  }
  return obj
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

/** Stringify a value, including the null-prototype objects the parsers return. */
function text(value: JsonValue): string {
  if (value === null || value === undefined) return ''
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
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
  return `VALUE=${text(value)}`
}

function toProperties(value: JsonValue, prefix = ''): string {
  if (!isPlainObject(value)) return `${prefix || 'value'}=${text(value)}`
  return Object.entries(value).flatMap(([key, item]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return isPlainObject(item) ? [toProperties(item, path)] : [`${path}=${text(item)}`]
  }).join('\n')
}

function parseIni(input: string): JsonValue {
  const root: { [key: string]: JsonValue } = {}
  let section: { [key: string]: JsonValue } = root
  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith(';') || line.startsWith('#')) continue
    const secMatch = /^\[([^\]]+)\]$/.exec(line)
    if (secMatch) {
      const name = secMatch[1].trim()
      const next: { [key: string]: JsonValue } = {}
      root[name] = next
      section = next
      continue
    }
    const eq = line.indexOf('=')
    if (eq === -1) continue
    section[line.slice(0, eq).trim()] = parseScalar(line.slice(eq + 1))
  }
  return root
}

function parseToml(input: string): JsonValue {
  return parseIni(input)
}

function parseNdjson(input: string): JsonValue[] {
  return input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as JsonValue)
}

function parseSqlInserts(input: string): JsonValue[] {
  const rows: JsonValue[] = []
  const re = /INSERT\s+INTO\s+[`"\w.]+\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(input)) !== null) {
    const cols = match[1].split(',').map((c) => c.trim().replace(/^[`"]|[`"]$/g, ''))
    const vals = match[2].split(',').map((v) => parseScalar(v.trim()))
    const row: { [key: string]: JsonValue } = {}
    cols.forEach((col, i) => {
      row[col] = vals[i] ?? null
    })
    rows.push(row)
  }
  if (rows.length === 0) throw new Error('Expected SQL INSERT INTO ... (...) VALUES (...) statements.')
  return rows
}

function toIniOrToml(value: JsonValue, isToml: boolean): string {
  if (!isPlainObject(value)) return `value = ${isToml ? JSON.stringify(value) : text(value)}`
  const lines: string[] = []
  const sections: [string, { [key: string]: JsonValue }][] = []
  for (const [k, v] of Object.entries(value)) {
    if (isPlainObject(v)) {
      sections.push([k, v])
    } else {
      const formatted = isToml ? JSON.stringify(v) : text(v)
      lines.push(`${k} = ${formatted}`)
    }
  }
  for (const [sec, obj] of sections) {
    if (lines.length > 0) lines.push('')
    lines.push(`[${sec}]`)
    for (const [k, v] of Object.entries(obj)) {
      lines.push(`${k} = ${isToml ? JSON.stringify(v) : text(v)}`)
    }
  }
  return lines.join('\n')
}

function toNdjson(value: JsonValue): string {
  const rows = Array.isArray(value) ? value : [value]
  return rows.map((r) => JSON.stringify(r)).join('\n')
}

function toSql(value: JsonValue): string {
  const rows = Array.isArray(value) ? value : [value]
  const objects = rows.map((r) => (isPlainObject(r) ? r : { value: r }))
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))))
  if (headers.length === 0) return ''
  const sqlVal = (v: JsonValue) => {
    if (v === null || v === undefined) return 'NULL'
    if (typeof v === 'number' || typeof v === 'boolean') return String(v)
    const str = typeof v === 'object' ? JSON.stringify(v) : String(v)
    return `'${str.replace(/'/g, "''")}'`
  }
  const cols = headers.join(', ')
  return objects
    .map((o) => `INSERT INTO data (${cols}) VALUES (${headers.map((h) => sqlVal(o[h] ?? null)).join(', ')});`)
    .join('\n')
}

function toMarkdownTable(value: JsonValue): string {
  const rows = Array.isArray(value) ? value : [value]
  const objects = rows.map((r) => (isPlainObject(r) ? r : { value: r }))
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))))
  if (headers.length === 0) return ''
  const cell = (v: JsonValue) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/\|/g, '\\|')
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...objects.map((o) => `| ${headers.map((h) => cell(o[h] ?? null)).join(' | ')} |`),
  ].join('\n')
}

function toHtmlTable(value: JsonValue): string {
  const rows = Array.isArray(value) ? value : [value]
  const objects = rows.map((r) => (isPlainObject(r) ? r : { value: r }))
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))))
  if (headers.length === 0) return '<table></table>'
  const cell = (v: JsonValue) => escapeXml(v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v))
  const thead = `<thead><tr>${headers.map((h) => `<th>${escapeXml(h)}</th>`).join('')}</tr></thead>`
  const tbody = `<tbody>${objects.map((o) => `<tr>${headers.map((h) => `<td>${cell(o[h] ?? null)}</td>`).join('')}</tr>`).join('')}</tbody>`
  return `<table>\n${thead}\n${tbody}\n</table>`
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
    case 'json5':
    case 'jsonc':
      parsed = JSON.parse(from === 'json' ? input : normalizeJson5(input)) as JsonValue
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
    case 'ini':
      parsed = parseIni(input)
      break
    case 'properties':
      parsed = parseProperties(input)
      break
    case 'toml':
      parsed = parseToml(input)
      break
    case 'ndjson':
      parsed = parseNdjson(input)
      break
    case 'sql':
      parsed = parseSqlInserts(input)
      break
    case 'md':
    case 'html':
      parsed = { text: input }
      break
  }

  switch (to) {
    case 'json':
    case 'json5':
    case 'jsonc':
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
    case 'toml':
      return toIniOrToml(parsed, true)
    case 'ini':
      return toIniOrToml(parsed, false)
    case 'properties':
      return toProperties(parsed)
    case 'ndjson':
      return toNdjson(parsed)
    case 'sql':
      return toSql(parsed)
    case 'md':
      return toMarkdownTable(parsed)
    case 'html':
      return toHtmlTable(parsed)
  }
}
