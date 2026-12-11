import { createHmac, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { effectiveSlotStatus, type AdSlotRow } from '../../src/lib/ads.ts'

const DEV_ADS_FILE = path.join(process.cwd(), '.bwb-ads.local')

export function supabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '')
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  return { url, anonKey, secretKey }
}

export function dodoConfig() {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY || ''
  const webhookSecret = process.env.DODO_PAYMENTS_WEBHOOK_SECRET || ''
  const productId = process.env.DODO_PRODUCT_ID || ''
  const isTest = apiKey.startsWith('dodo_test_') || process.env.DODO_PAYMENTS_ENV === 'test'
  const baseUrl = isTest ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com'
  return { apiKey, webhookSecret, productId, baseUrl, isTest }
}

export function readDevSlots(): Record<string, AdSlotRow> {
  try {
    if (!existsSync(DEV_ADS_FILE)) return {}
    const parsed = JSON.parse(readFileSync(DEV_ADS_FILE, 'utf8'))
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, AdSlotRow>) : {}
  } catch {
    return {}
  }
}

export function writeDevSlot(row: AdSlotRow) {
  const current = readDevSlots()
  current[row.id] = row
  writeFileSync(DEV_ADS_FILE, JSON.stringify(current, null, 2))
}

export async function verifyDodoPayment(
  dodoBase: string,
  apiKey: string,
  ids: { sessionId?: string | null; paymentId?: string | null },
): Promise<
  | { ok: true; paymentId: string | null; subscriptionId: string | null }
  | { ok: false; status: string; error: string }
> {
  const headers = { Authorization: `Bearer ${apiKey}` }
  const sessionId = typeof ids.sessionId === 'string' ? ids.sessionId.trim() : ''
  const paymentId = typeof ids.paymentId === 'string' ? ids.paymentId.trim() : ''
  let lastStatus = 'pending'

  if (sessionId) {
    try {
      const res = await fetch(`${dodoBase}/checkouts/${encodeURIComponent(sessionId)}`, { headers })
      if (res.ok) {
        const data = (await res.json()) as {
          payment_status?: string | null
          payment_id?: string | null
          subscription_id?: string | null
        }
        if (data.payment_status === 'succeeded') {
          return {
            ok: true,
            paymentId: data.payment_id ?? (paymentId || null),
            subscriptionId: data.subscription_id ?? null,
          }
        }
        lastStatus = data.payment_status || 'pending'
        if (!paymentId) {
          return { ok: false, status: lastStatus, error: `Payment status is ${lastStatus}.` }
        }
      }
    } catch {
      // Fall through to paymentId lookup or unknown status
    }
  }

  if (paymentId) {
    try {
      const res = await fetch(`${dodoBase}/payments/${encodeURIComponent(paymentId)}`, { headers })
      if (res.ok) {
        const data = (await res.json()) as {
          status?: string | null
          payment_id?: string | null
          subscription_id?: string | null
        }
        if (data.status === 'succeeded') {
          return {
            ok: true,
            paymentId: data.payment_id ?? paymentId,
            subscriptionId: data.subscription_id ?? null,
          }
        }
        lastStatus = data.status || 'pending'
        return { ok: false, status: lastStatus, error: `Payment status is ${lastStatus}.` }
      }
    } catch {
      // Fall through
    }
  }

  return { ok: false, status: 'unknown', error: 'Could not verify payment with Dodo.' }
}

export async function releasePendingSlot(
  slotId: string,
  sbUrl: string,
  secretKey: string,
  isTest: boolean,
): Promise<AdSlotRow | null> {
  const emptyRow: AdSlotRow = {
    id: slotId,
    status: 'available',
    title: null,
    tagline: null,
    target_url: null,
    icon_url: null,
    reserved_until: null,
    expires_at: null,
  }

  if (sbUrl && secretKey) {
    const res = await fetch(
      `${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}&status=eq.pending`,
      {
        method: 'PATCH',
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          status: 'available',
          title: null,
          tagline: null,
          target_url: null,
          icon_url: null,
          reserved_until: null,
          updated_at: new Date().toISOString(),
        }),
      },
    ).catch(() => null)
    if (res?.ok) {
      const rows = (await res.json()) as AdSlotRow[]
      if (rows.length > 0) return rows[0]
    }
    const curRes = await fetch(
      `${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}&select=id,status,title,tagline,target_url,icon_url,reserved_until,expires_at`,
      { headers: { apikey: secretKey, Authorization: `Bearer ${secretKey}` } },
    ).catch(() => null)
    if (curRes?.ok) {
      const rows = (await curRes.json()) as AdSlotRow[]
      return rows[0] ?? emptyRow
    }
    return emptyRow
  }

  if (isTest) {
    const devRows = readDevSlots()
    const existing = devRows[slotId]
    if (!existing || effectiveSlotStatus(existing) !== 'active') {
      writeDevSlot(emptyRow)
      return emptyRow
    }
    return existing
  }

  return null
}

export function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  const preParsed = (req as IncomingMessage & { body?: unknown }).body
  if (preParsed !== undefined && preParsed !== null) {
    if (typeof preParsed === 'object' && !Array.isArray(preParsed)) {
      return preParsed as Record<string, unknown>
    }
    if (typeof preParsed === 'string') {
      try {
        const parsed = JSON.parse(preParsed) as unknown
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : null
      } catch {
        return null
      }
    }
  }
  const raw = await readBody(req)
  if (!raw.trim()) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

export function verifyDodoWebhookSignature(
  rawBody: string,
  headers: Record<string, string | string[] | undefined>,
  secret: string,
): boolean {
  if (!secret) return false
  const id = firstHeader(headers['webhook-id'])
  const timestamp = firstHeader(headers['webhook-timestamp'])
  const sigHeader = firstHeader(headers['webhook-signature'])
  if (!id || !timestamp || !sigHeader) return false

  const tsNum = Number(timestamp)
  if (!Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) {
    return false
  }

  const keyStr = secret.startsWith('whsec_') ? secret.slice(6) : secret
  const keyBytes = Buffer.from(keyStr, 'base64')
  const signedPayload = `${id}.${timestamp}.${rawBody}`
  const expected = createHmac('sha256', keyBytes).update(signedPayload).digest('base64')

  const signatures = sigHeader.split(' ').map((part) => {
    const [, val] = part.split(',')
    return val || part
  })
  return signatures.some((sig) => {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    return a.length === b.length && timingSafeEqual(a, b)
  })
}

function firstHeader(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || '' : value || ''
}
