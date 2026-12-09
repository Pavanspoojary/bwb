export type SubtitleTarget = 'srt' | 'vtt' | 'ass' | 'sbv' | 'ttml' | 'lrc' | 'txt'

export interface Cue {
  start: number
  end: number
  text: string
}

const clean = (text: string) =>
  text
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/<\/?[^>]+>/g, '')
    .replace(/\\N|\\n/g, '\n')
    .trim()

function parseTimestamp(raw: string) {
  const match = raw.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})$/)
  if (match) {
    const [, h = '0', m, s, ms] = match
    return ((Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000) + Number(ms.padEnd(3, '0'))
  }
  const plain = Number(raw.trim())
  return Number.isFinite(plain) ? plain * 1000 : 0
}

function parseBlocks(input: string, separator = /^\s*$/m) {
  return input.split(separator).map((block) => block.trim()).filter(Boolean)
}

function parseSrt(input: string): Cue[] {
  return parseBlocks(input, /\r?\n\s*\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/)
      const timing = lines.findIndex((line) => line.includes('-->'))
      if (timing < 0) return null
      const [from, to] = lines[timing].split('-->')
      return {
        start: parseTimestamp(from),
        end: parseTimestamp((to ?? '').trim().split(/\s+/)[0]),
        text: clean(lines.slice(timing + 1).join('\n')),
      }
    })
    .filter((cue): cue is Cue => Boolean(cue && cue.text))
}

function parseVtt(input: string): Cue[] {
  const body = input.replace(/^WEBVTT[^\n]*\n/, '').replace(/^NOTE[\s\S]*?\n\n/gm, '')
  return parseBlocks(body, /\r?\n\s*\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/)
      const timing = lines.findIndex((line) => line.includes('-->'))
      if (timing < 0) return null
      const [from, to] = lines[timing].split('-->')
      return {
        start: parseTimestamp(from.replace(/^\s+/, '')),
        end: parseTimestamp((to ?? '').trim().split(/\s+/)[0]),
        text: clean(lines.slice(timing + 1).join('\n')),
      }
    })
    .filter((cue): cue is Cue => Boolean(cue && cue.text))
}

function parseAss(input: string): Cue[] {
  const lines = input.split(/\r?\n/)
  let fields: string[] | null = null
  const cues: Cue[] = []

  for (const line of lines) {
    if (/^Format:/i.test(line)) {
      fields = line.replace(/^Format:\s*/i, '').split(',').map((field) => field.trim().toLowerCase())
      continue
    }
    if (!/^Dialogue:/i.test(line) || !fields) continue
    const parts = line.replace(/^Dialogue:\s*/i, '').split(',')
    if (parts.length < fields.length) continue
    // Text is always the last field and may itself contain commas.
    const tail = parts.splice(fields.length - 1).join(',')
    const row: Record<string, string> = {}
    fields.slice(0, -1).forEach((field, index) => { row[field] = parts[index] })
    row.text = tail
    const start = parseAssTime(row.start)
    const end = parseAssTime(row.end)
    const text = clean(row.text)
    if (text) cues.push({ start, end: Math.max(end, start + 500), text })
  }
  return cues
}

function parseAssTime(raw = '') {
  const match = raw.trim().match(/^(\d+):(\d{1,2}):(\d{1,2})[.,](\d{1,3})$/)
  if (!match) return 0
  const [, h, m, s, cs] = match
  return (Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000 + Number(cs.padEnd(3, '0'))
}

function parseSbv(input: string): Cue[] {
  return parseBlocks(input, /\r?\n\s*\r?\n/)
    .map((block) => {
      const [timing, ...rest] = block.split(/\r?\n/)
      const [from, to] = timing.split(',')
      if (!to) return null
      return { start: parseTimestamp(from), end: parseTimestamp(to), text: clean(rest.join('\n')) }
    })
    .filter((cue): cue is Cue => Boolean(cue && cue.text))
}

function parseLrc(input: string): Cue[] {
  const stamp = /\[(\d{1,2}):(\d{2}(?:[.:]\d{1,3})?)\]/g
  const cues: Cue[] = []
  for (const line of input.split(/\r?\n/)) {
    const times = [...line.matchAll(stamp)]
    if (!times.length) continue
    const text = clean(line.replace(stamp, ''))
    if (!text) continue
    for (const [, m, s] of times) {
      cues.push({ start: (Number(m) * 60 + Number(s.replace(':', '.'))) * 1000, end: 0, text })
    }
  }
  return cues.sort((a, b) => a.start - b.start).map((cue, index, all) => ({
    ...cue,
    end: all[index + 1]?.start ?? cue.start + 4000,
  }))
}

function parseMicroDvd(input: string): Cue[] {
  const cues: Cue[] = []
  for (const line of input.split(/\r?\n/)) {
    const match = line.match(/^\{(\d+)\}\{(\d+)\}(.*)$/)
    if (!match) continue
    const text = clean(match[3].replace(/\{[^}]*\}/g, '\n'))
    if (text) cues.push({ start: Number(match[1]) * 41.7, end: Number(match[2]) * 41.7, text })
  }
  return cues
}

function parseTtml(input: string): Cue[] {
  const doc = new DOMParser().parseFromString(input, 'application/xml')
  const time = (value: string | null) => {
    if (!value) return 0
    const clock = value.match(/^(\d+):(\d{2}):(\d{2})(?:\.(\d+))?$/)
    if (clock) {
      const [, h, m, s, frac = '0'] = clock
      return (Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000 + Number(frac.padEnd(3, '0').slice(0, 3))
    }
    const offset = value.match(/^([\d.]+)(h|m|s|ms)$/)
    if (!offset) return 0
    const amount = Number(offset[1])
    return amount * ({ h: 3_600_000, m: 60_000, s: 1000, ms: 1 }[offset[2] as 'h'] ?? 1)
  }
  return Array.from(doc.getElementsByTagName('p'))
    .map((node) => ({
      start: time(node.getAttribute('begin')),
      end: time(node.getAttribute('end')),
      text: clean(node.textContent ?? ''),
    }))
    .filter((cue) => cue.text)
}

function parseSami(input: string): Cue[] {
  const cues: Cue[] = []
  const blocks = input.split(/<sync[^>]*start\s*=\s*"?(\d+)"?[^>]*>/i)
  for (let i = 1; i < blocks.length; i += 2) {
    const start = Number(blocks[i])
    const text = clean((blocks[i + 1] ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
    if (text) cues.push({ start, end: start + 3000, text })
  }
  return cues
}

export function parseSubtitles(input: string, source: string): Cue[] {
  const cues =
    source === 'vtt' ? parseVtt(input)
    : source === 'ass' || source === 'ssa' ? parseAss(input)
    : source === 'sbv' ? parseSbv(input)
    : source === 'lrc' ? parseLrc(input)
    : source === 'sub' ? parseMicroDvd(input)
    : source === 'ttml' || source === 'dfxp' ? parseTtml(input)
    : source === 'smi' || source === 'sami' ? parseSami(input)
    : parseSrt(input)

  if (!cues.length) throw new Error('No subtitle cues were found in this file.')
  return cues
}

function stamp(ms: number, separator: ',' | '.') {
  const total = Math.max(0, Math.round(ms))
  const h = Math.floor(total / 3_600_000)
  const m = Math.floor((total % 3_600_000) / 60_000)
  const s = Math.floor((total % 60_000) / 1000)
  const milli = total % 1000
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${separator}${String(milli).padStart(3, '0')}`
}

export function serializeSubtitles(cues: Cue[], target: SubtitleTarget): string {
  if (target === 'txt') return cues.map((cue) => cue.text.replace(/\n/g, ' ')).join('\n')

  if (target === 'srt') {
    return cues.map((cue, index) =>
      `${index + 1}\n${stamp(cue.start, ',')} --> ${stamp(cue.end, ',')}\n${cue.text}\n`
    ).join('\n')
  }

  if (target === 'vtt') {
    return `WEBVTT\n\n${cues.map((cue) => `${stamp(cue.start, '.')} --> ${stamp(cue.end, '.')}\n${cue.text}\n`).join('\n')}`
  }

  if (target === 'sbv') {
    const time = (ms: number) => stamp(ms, '.').replace(/^0+([0-9]+:)/, '$1')
    return cues.map((cue) => `${time(cue.start)},${time(cue.end)}\n${cue.text}\n`).join('\n')
  }

  if (target === 'lrc') {
    return cues.map((cue) => {
      const time = Math.round(cue.start / 10)
      const minutes = String(Math.floor(time / 6000)).padStart(2, '0')
      const seconds = String(Math.floor(time / 100) % 60).padStart(2, '0')
      const fraction = String(time % 100).padStart(2, '0')
      return `[${minutes}:${seconds}.${fraction}]${cue.text.replace(/\n/g, ' ')}`
    }).join('\n')
  }

  if (target === 'ttml') {
    const paragraphs = cues.map((cue) => {
      const text = cue.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')
      return `<p begin="${stamp(cue.start, '.')}" end="${stamp(cue.end, '.')}">${text}</p>`
    })
    return `<?xml version="1.0" encoding="UTF-8"?>\n<tt xmlns="http://www.w3.org/ns/ttml"><body><div>\n${paragraphs.join('\n')}\n</div></body></tt>\n`
  }

  const assTime = (ms: number) => {
    const total = Math.max(0, Math.round(ms))
    const h = Math.floor(total / 3_600_000)
    const m = Math.floor((total % 3_600_000) / 60_000)
    const s = Math.floor((total % 60_000) / 1000)
    const cs = Math.round((total % 1000) / 10)
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
  }
  return [
    '[Script Info]',
    'ScriptType: v4.00+',
    'WrapStyle: 0',
    'PlayResX: 1920',
    'PlayResY: 1080',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: Default,Arial,54,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2,1,2,40,40,60,1',
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...cues.map((cue) =>
      `Dialogue: 0,${assTime(cue.start)},${assTime(cue.end)},Default,,0,0,0,,${cue.text.replace(/\n/g, '\\N')}`
    ),
    '',
  ].join('\n')
}

export function convertSubtitles(input: string, source: string, target: SubtitleTarget) {
  return serializeSubtitles(parseSubtitles(input, source), target)
}
