export function cleanLink(input: string) {
  const raw = input.trim()
  if (!/^https?:\/\/\S+$/i.test(raw) || !URL.canParse(raw)) throw Error('Enter a complete HTTP or HTTPS URL.')
  const [base, hash = ''] = raw.split(/(?=#)/, 2)
  const fragment = hash ? raw.slice(base.length) : ''
  const i = base.indexOf('?')
  const removed: string[] = []
  if (i < 0) return { url: raw, removed }
  const kept = base
    .slice(i + 1)
    .split('&')
    .filter((part) => {
      const name = new URLSearchParams(part).keys().next().value || ''
      if (
        !/^(utm_.+|fbclid|gclid|msclkid|mc_cid|mc_eid|twclid|ttclid|gbraid|wbraid|dclid|igshid)$/i.test(name)
      )
        return true
      removed.push(name)
      return false
    })
  return { url: base.slice(0, i) + (kept.length ? '?' + kept.join('&') : '') + fragment, removed }
}

export function splitText(text: string, limit: number) {
  if (!Number.isInteger(limit) || limit < 1) throw Error('Choose a positive whole number.')
  const chars = Array.from(text)
  const parts: string[] = []
  for (let i = 0; i < chars.length;) {
    let end = Math.min(i + limit, chars.length)
    if (end < chars.length && !/\s/u.test(chars[end])) {
      let boundary = end
      while (boundary > i && !/\s/u.test(chars[boundary - 1])) boundary--
      if (boundary > i) end = boundary
    }
    parts.push(chars.slice(i, end).join(''))
    i = end
  }
  return parts
}

export function diffJson(before: string, after: string) {
  const changes: string[] = []
  const kind = (v: unknown) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v)
  function compare(a: unknown, b: unknown, path: string, depth: number) {
    if (depth > 150 || changes.length > 5000)
      throw Error('Too many changes or nesting levels. Compare smaller sections.')
    if (a === b) return
    if (kind(a) !== kind(b) || a === null || typeof a !== 'object') {
      changes.push(path + '  ' + JSON.stringify(a) + ' → ' + JSON.stringify(b))
      return
    }
    const left = a as Record<string, unknown>,
      right = b as Record<string, unknown>
    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
      const p = path + '[' + (Array.isArray(a) ? key : JSON.stringify(key)) + ']'
      if (!Object.hasOwn(right, key)) changes.push('− ' + p + ' ' + JSON.stringify(left[key]))
      else if (!Object.hasOwn(left, key)) changes.push('+ ' + p + ' ' + JSON.stringify(right[key]))
      else compare(left[key], right[key], p, depth + 1)
    }
  }
  const parse = (s: string, label: string) => {
    try {
      return JSON.parse(s, (_key, value) => {
        if (
          typeof value === 'number' &&
          (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))
        )
          throw Error()
        return value
      })
    } catch {
      throw Error('Check ' + label + ' JSON syntax and quote large numeric IDs.')
    }
  }
  compare(parse(before, 'original'), parse(after, 'updated'), '$', 0)
  return changes
}

export function csvTable(raw: string) {
  const rows: string[][] = []
  let row: string[] = [],
    value = '',
    quoted = false,
    closed = false
  const text = raw.replace(/^\uFEFF/, '')
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n'
    if (quoted) {
      if (c !== '"') value += c
      else if (text[i + 1] === '"') {
        value += '"'
        i++
      } else {
        quoted = false
        closed = true
      }
    } else if (c === ',' || c === '\r' || c === '\n') {
      if (c === ',' || row.length || value || closed) row.push(value)
      value = ''
      closed = false
      if (c !== ',' && row.length) {
        rows.push(row)
        row = []
      }
      if (c === '\r' && text[i + 1] === '\n') i++
    } else if (closed) throw Error('Unexpected text after closing quote.')
    else if (c === '"' && !value) quoted = true
    else if (c === '"') throw Error('Unexpected quote in CSV.')
    else value += c
  }
  if (quoted || rows.length < 2 || rows.some((r) => r.length !== rows[0].length))
    throw Error('Use a header and consistent comma-separated rows. Check quotes.')
  if (new Set(rows[0]).size !== rows[0].length || rows[0].some((h) => !h.trim()))
    throw Error('Column headings must be unique and nonempty.')
  return rows
}

export function joinTables(left: string[][], right: string[][], a: number, b: number) {
  function index(rows: string[][], col: number) {
    const map = new Map<string, string[]>()
    for (const row of rows.slice(1)) {
      const key = row[col]
      if (!key?.trim()) throw Error('Missing key in ' + rows[0][col])
      if (map.has(key))
        throw Error('Duplicate key “' + key + '” in ' + rows[0][col] + '. Choose a unique column.')
      map.set(key, row)
    }
    return map
  }
  const l = index(left, a),
    r = index(right, b)
  const headers = [...left[0]]
  right[0].forEach((h, i) => {
    if (i === b) return
    while (headers.includes(h)) h = 'right.' + h
    headers.push(h)
  })
  const rows = [headers]
  for (const [k, v] of l) {
    const other = r.get(k)
    if (other) rows.push([...v, ...other.filter((_, i) => i !== b)])
  }
  const escape = (s: string) =>
    '"' + (/^\s*[=+@-]/.test(s) && !/^-\d+(\.\d+)?$/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  return { count: rows.length - 1, csv: rows.map((row) => row.map(escape).join(',')).join('\r\n') }
}
