export type EmailInput = 'eml' | 'emlx' | 'mbox' | 'mbx' | 'vcf' | 'vcard' | 'ics' | 'ical' | 'ifb' | 'vcs'
export type EmailOutput = 'txt' | 'json' | 'html' | 'md' | 'pdf'

interface Message {
  from: string
  to: string
  cc: string
  subject: string
  date: string
  body: string
}

interface Contact {
  name: string
  emails: string[]
  phones: string[]
  organization: string
  note: string
}

interface Event {
  summary: string
  start: string
  end: string
  location: string
  description: string
}

interface Parsed {
  kind: 'message' | 'contact' | 'event'
  items: (Message | Contact | Event)[]
}

function decodeBytes(bytes: Uint8Array, charset = 'utf-8') {
  try {
    return new TextDecoder(charset).decode(bytes)
  } catch {
    return new TextDecoder('utf-8').decode(bytes)
  }
}

function decodeQuotedPrintable(text: string) {
  const bytes: number[] = []
  const clean = text.replace(/=\r?\n/g, '')
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(clean.slice(i + 1, i + 3))) {
      bytes.push(parseInt(clean.slice(i + 1, i + 3), 16))
      i += 2
    } else {
      bytes.push(clean.charCodeAt(i) & 0xff)
    }
  }
  return new Uint8Array(bytes)
}

function decodeBody(body: string, encoding: string, charset: string) {
  const normalized = encoding.toLowerCase()
  if (normalized === 'base64') {
    try {
      return decodeBytes(Uint8Array.from(atob(body.replace(/\s+/g, '')), (char) => char.charCodeAt(0)), charset)
    } catch {
      return body
    }
  }
  if (normalized === 'quoted-printable') return decodeBytes(decodeQuotedPrintable(body), charset)
  return body
}

function parseHeaders(text: string) {
  const headers = new Map<string, string>()
  let current = ''
  for (const line of text.split(/\r?\n/)) {
    if (/^[ \t]/.test(line) && current) headers.set(current, `${headers.get(current) ?? ''} ${line.trim()}`)
    else {
      const colon = line.indexOf(':')
      if (colon < 0) continue
      current = line.slice(0, colon).trim().toLowerCase()
      headers.set(current, line.slice(colon + 1).trim())
    }
  }
  return headers
}

function header(headers: Map<string, string>, name: string) {
  return headers.get(name) ?? ''
}

function mimeBody(raw: string, headers: Map<string, string>): string {
  const contentType = header(headers, 'content-type')
  const boundary = /boundary="?([^";]+)"?/i.exec(contentType)?.[1]
  if (!boundary) {
    return decodeBody(raw, header(headers, 'content-transfer-encoding'), /charset="?([^";]+)"?/i.exec(contentType)?.[1] ?? 'utf-8')
  }

  const parts = raw.split(`--${boundary}`).slice(1, -1)
  let html = ''
  for (const part of parts) {
    const split = part.match(/^\r?\n([\s\S]*?)\r?\n\r?\n([\s\S]*)$/)
    if (!split) continue
    const partHeaders = parseHeaders(split[1])
    const type = header(partHeaders, 'content-type')
    if (/multipart\//i.test(type)) return mimeBody(split[2], partHeaders)
    const decoded = decodeBody(split[2], header(partHeaders, 'content-transfer-encoding'), /charset="?([^";]+)"?/i.exec(type)?.[1] ?? 'utf-8')
    if (/text\/plain/i.test(type)) return decoded.trim()
    if (/text\/html/i.test(type)) html = decoded
  }
  return html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').trim()
}

function parseMessage(raw: string): Message {
  const split = raw.match(/^([\s\S]*?)\r?\n\r?\n([\s\S]*)$/)
  const headers = parseHeaders(split?.[1] ?? '')
  const body = mimeBody(split?.[2] ?? '', headers)
  return {
    from: header(headers, 'from'),
    to: header(headers, 'to'),
    cc: header(headers, 'cc'),
    subject: header(headers, 'subject'),
    date: header(headers, 'date'),
    body,
  }
}

function unfold(text: string) {
  return text.replace(/\r?\n[ \t]/g, '')
}

function unescapeProperty(value: string) {
  return value.replace(/\\([\\;,nN])/g, (_, char: string) =>
    char === 'n' || char === 'N' ? '\n' : char
  )
}

function parseVcards(text: string): Contact[] {
  const contacts: Contact[] = []
  for (const block of unfold(text).split(/BEGIN:VCARD/i).slice(1)) {
    const lines = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const contact: Contact = { name: '', emails: [], phones: [], organization: '', note: '' }
    for (const line of lines) {
      if (/^END:VCARD/i.test(line)) break
      const colon = line.indexOf(':')
      if (colon < 0) continue
      const key = line.slice(0, colon).split(';')[0].toLowerCase()
      const value = unescapeProperty(line.slice(colon + 1))
      if (key === 'fn') contact.name = value
      else if (key === 'n' && !contact.name) contact.name = value.split(';').filter(Boolean).join(' ')
      else if (key === 'email') contact.emails.push(value)
      else if (key === 'tel') contact.phones.push(value)
      else if (key === 'org') contact.organization = value
      else if (key === 'note') contact.note = value
    }
    contacts.push(contact)
  }
  if (!contacts.length) throw new Error('No contacts were found in this vCard file.')
  return contacts
}

function unescapeIcs(value: string) {
  return value.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\')
}

function parseEvents(text: string): Event[] {
  const unfolded = unfold(text)
  const events: Event[] = []
  for (const block of unfolded.split(/BEGIN:VEVENT/i).slice(1)) {
    const event: Event = { summary: '', start: '', end: '', location: '', description: '' }
    for (const line of block.split(/\r?\n/)) {
      if (/^END:VEVENT/i.test(line)) break
      const colon = line.indexOf(':')
      if (colon < 0) continue
      const key = line.slice(0, colon).split(';')[0].toUpperCase()
      const value = unescapeIcs(line.slice(colon + 1))
      if (key === 'SUMMARY') event.summary = value
      else if (key === 'DTSTART') event.start = value
      else if (key === 'DTEND') event.end = value
      else if (key === 'LOCATION') event.location = value
      else if (key === 'DESCRIPTION') event.description = value
    }
    events.push(event)
  }
  if (events.length) return events

  // Free/busy files (.ifb) carry their window in VFREEBUSY instead of VEVENT.
  for (const block of unfolded.split(/BEGIN:VFREEBUSY/i).slice(1)) {
    const event: Event = { summary: 'Free/busy', start: '', end: '', location: '', description: '' }
    for (const line of block.split(/\r?\n/)) {
      if (/^END:VFREEBUSY/i.test(line)) break
      const colon = line.indexOf(':')
      if (colon < 0) continue
      const key = line.slice(0, colon).split(';')[0].toUpperCase()
      const value = unescapeIcs(line.slice(colon + 1))
      if (key === 'DTSTART') event.start = value
      else if (key === 'DTEND') event.end = value
      else if (key === 'FREEBUSY') event.description = value
      else if (key === 'ORGANIZER') event.location = value
    }
    if (event.start || event.end || event.description) events.push(event)
  }
  if (!events.length) throw new Error('No events were found in this calendar file.')
  return events
}

function parseEmail(text: string, source: EmailInput): Parsed {
  if (source === 'vcf' || source === 'vcard') return { kind: 'contact', items: parseVcards(text) }
  if (source === 'ics' || source === 'ical' || source === 'ifb' || source === 'vcs') {
    return { kind: 'event', items: parseEvents(text) }
  }
  if (source === 'mbox' || source === 'mbx') {
    const messages = text.split(/^From .*$/m).map((part) => part.trim()).filter(Boolean).map(parseMessage)
    if (!messages.length) throw new Error('No messages were found in this mailbox.')
    return { kind: 'message', items: messages }
  }
  const message = parseMessage(source === 'emlx' ? text.replace(/^\d+\s*\n/, '') : text)
  if (!message.subject && !message.from && !message.body) throw new Error('This file has no readable email headers or body.')
  return { kind: 'message', items: [message] }
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function messageText(message: Message) {
  return [
    `From: ${message.from}`,
    message.to ? `To: ${message.to}` : '',
    message.cc ? `Cc: ${message.cc}` : '',
    `Subject: ${message.subject}`,
    message.date ? `Date: ${message.date}` : '',
    '',
    message.body,
  ].filter((line, index) => line !== '' || index > 0).join('\n').trim()
}

function contactText(contact: Contact) {
  return [
    contact.name || '(no name)',
    contact.organization ? `Organization: ${contact.organization}` : '',
    ...contact.emails.map((email) => `Email: ${email}`),
    ...contact.phones.map((phone) => `Phone: ${phone}`),
    contact.note ? `Note: ${contact.note}` : '',
  ].filter(Boolean).join('\n')
}

function eventText(event: Event) {
  return [
    event.summary || '(untitled event)',
    event.start ? `Start: ${event.start}` : '',
    event.end ? `End: ${event.end}` : '',
    event.location ? `Location: ${event.location}` : '',
    event.description,
  ].filter(Boolean).join('\n')
}

function itemText(kind: Parsed['kind'], item: Message | Contact | Event) {
  if (kind === 'message') return messageText(item as Message)
  if (kind === 'contact') return contactText(item as Contact)
  return eventText(item as Event)
}

function toText(parsed: Parsed) {
  return parsed.items.map((item) => itemText(parsed.kind, item)).join('\n\n---\n\n')
}

function toMarkdown(parsed: Parsed) {
  return parsed.items.map((item, index) => {
    const heading = parsed.kind === 'message'
      ? (item as Message).subject || `Message ${index + 1}`
      : parsed.kind === 'contact'
        ? (item as Contact).name || `Contact ${index + 1}`
        : (item as Event).summary || `Event ${index + 1}`
    const body = itemText(parsed.kind, item)
    return `## ${heading}\n\n${body}`
  }).join('\n\n')
}

function toHtml(parsed: Parsed) {
  const body = parsed.items.map((item) => `<article><pre>${escapeHtml(itemText(parsed.kind, item))}</pre></article>`).join('\n')
  return `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Converted ${parsed.kind}</title></head>\n<body>\n${body}\n</body>\n</html>`
}

export async function convertEmail(file: File, source: EmailInput, target: EmailOutput): Promise<Blob> {
  const parsed = parseEmail(await file.text(), source)
  if (target === 'json') {
    return new Blob([JSON.stringify({ type: parsed.kind, items: parsed.items }, null, 2)], { type: 'application/json;charset=utf-8' })
  }
  if (target === 'pdf') {
    const { buildSimplePdf } = await import('./documents.ts')
    return buildSimplePdf(toText(parsed))
  }
  const text = target === 'md' ? toMarkdown(parsed)
    : target === 'html' ? toHtml(parsed)
    : toText(parsed)
  return new Blob([text], { type: target === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8' })
}
