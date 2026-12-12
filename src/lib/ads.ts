export const AD_SLOT_IDS = [
  'left-1',
  'left-2',
  'left-3',
  'right-1',
  'right-2',
  'right-3',
] as const

export type AdSlotId = (typeof AD_SLOT_IDS)[number]
export type AdSlotStatus = 'available' | 'pending' | 'active'

export const AD_PRICE_MONTHLY_USD = 29

export interface PublicAdSlot {
  id: AdSlotId
  status: AdSlotStatus
  title: string | null
  tagline: string | null
  targetUrl: string | null
  iconUrl: string | null
  expiresAt: string | null
}

export interface AdSlotRow {
  id: string
  status: string
  title: string | null
  tagline: string | null
  target_url: string | null
  icon_url: string | null
  reserved_until: string | null
  expires_at: string | null
}

export function isValidSlotId(value: unknown): value is AdSlotId {
  return typeof value === 'string' && (AD_SLOT_IDS as readonly string[]).includes(value)
}

export function sanitizeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 300) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function sanitizeIconUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 45_000 ? trimmed : null
  }
  return sanitizeHttpsUrl(trimmed)
}

const BLOCKED_DOMAIN_RE =
  /(?:\.(?:xxx|porn|sex|adult)(?:[/?#:]|$)|(?:pornhub|xvideos|xnxx|xhamster|redtube|youporn|onlyfans|fansly|chaturbate|stripchat|brazzers|camsoda|livejasmin|spankbang))/i

const BLOCKED_WORDS_RE =
  /\b(?:sex|sexy|sexual|porn|porno|pornography|xxx|nsfw|hentai|erotic|erotica|escort|escorts|camgirl|camgirls|nude|nudes|nudity|milf|fetish|bdsm|brothel|stripper|strippers|fuck|fucking|shit|bitch|cock|pussy|dick|boobs|tits|blowjob|handjob|masturbate|orgasm|viagra|cialis|casino|gambling|betting|sportsbook)\b/i

function deLeet(text: string): string {
  return text
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
}

export function containsBlockedAdContent(raw: string): boolean {
  const lower = raw.toLowerCase()
  const normalized = deLeet(lower)
  return (
    BLOCKED_DOMAIN_RE.test(lower) ||
    BLOCKED_DOMAIN_RE.test(normalized) ||
    BLOCKED_WORDS_RE.test(lower) ||
    BLOCKED_WORDS_RE.test(normalized)
  )
}

export function sanitizeAdInput(input: {
  slotId?: unknown
  title?: unknown
  tagline?: unknown
  targetUrl?: unknown
  iconUrl?: unknown
}): { ok: true; value: { slotId: AdSlotId; title: string; tagline: string; targetUrl: string; iconUrl: string | null } } | { ok: false; error: string } {
  if (!isValidSlotId(input.slotId)) {
    return { ok: false, error: 'Invalid ad slot selected.' }
  }
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, 32) : ''
  if (title.length < 2) {
    return { ok: false, error: 'Brand name must be at least 2 characters.' }
  }
  const tagline = typeof input.tagline === 'string' ? input.tagline.trim().slice(0, 64) : ''
  if (tagline.length < 4) {
    return { ok: false, error: 'Tagline must be at least 4 characters.' }
  }
  const targetUrl = sanitizeHttpsUrl(input.targetUrl)
  if (!targetUrl) {
    return { ok: false, error: 'Enter a valid https:// destination URL.' }
  }
  let iconUrl: string | null = null
  if (typeof input.iconUrl === 'string' && input.iconUrl.trim() !== '') {
    iconUrl = sanitizeIconUrl(input.iconUrl)
    if (!iconUrl) {
      return { ok: false, error: 'Logo must be a PNG/JPG/WebP image (or valid https:// URL).' }
    }
  }
  if (
    containsBlockedAdContent(title) ||
    containsBlockedAdContent(tagline) ||
    containsBlockedAdContent(targetUrl) ||
    (iconUrl && !iconUrl.startsWith('data:') && containsBlockedAdContent(iconUrl))
  ) {
    return { ok: false, error: 'Ad content or URL contains prohibited terms.' }
  }
  return { ok: true, value: { slotId: input.slotId, title, tagline, targetUrl, iconUrl } }
}

export function effectiveSlotStatus(row: AdSlotRow, nowMs = Date.now()): AdSlotStatus {
  if (row.status === 'active') {
    if (row.expires_at && Date.parse(row.expires_at) <= nowMs) return 'available'
    return 'active'
  }
  if (row.status === 'pending') {
    if (row.reserved_until && Date.parse(row.reserved_until) <= nowMs) return 'available'
    return 'pending'
  }
  return 'available'
}

export function toPublicSlot(row: AdSlotRow, nowMs = Date.now()): PublicAdSlot | null {
  if (!isValidSlotId(row.id)) return null
  const status = effectiveSlotStatus(row, nowMs)
  if (status === 'available') {
    return {
      id: row.id,
      status: 'available',
      title: null,
      tagline: null,
      targetUrl: null,
      iconUrl: null,
      expiresAt: null,
    }
  }
  return {
    id: row.id,
    status,
    title: status === 'active' ? row.title : null,
    tagline: status === 'active' ? row.tagline : null,
    targetUrl: status === 'active' ? row.target_url : null,
    iconUrl: status === 'active' ? row.icon_url : null,
    expiresAt: row.expires_at,
  }
}

export function emptyPublicSlots(): PublicAdSlot[] {
  return AD_SLOT_IDS.map((id) => ({
    id,
    status: 'available',
    title: null,
    tagline: null,
    targetUrl: null,
    iconUrl: null,
    expiresAt: null,
  }))
}

export function withSponsorUtm(rawUrl: string, slotId: AdSlotId): string {
  try {
    const parsed = new URL(rawUrl)
    if (!parsed.searchParams.has('utm_source')) {
      parsed.searchParams.set('utm_source', 'builtwhilebroke')
      parsed.searchParams.set('utm_medium', 'sponsor')
      parsed.searchParams.set('utm_content', slotId)
    }
    return parsed.toString()
  } catch {
    return rawUrl
  }
}
