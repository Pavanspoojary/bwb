import type { IncomingMessage, ServerResponse } from 'node:http'
import { effectiveSlotStatus, sanitizeAdInput, type AdSlotRow } from '../../src/lib/ads.ts'
import {
  dodoConfig,
  readDevSlots,
  readJsonBody,
  releasePendingSlot,
  sendJson,
  supabaseConfig,
  writeDevSlot,
} from './_lib.ts'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  const { url: sbUrl, secretKey } = supabaseConfig()
  const { apiKey, productId, baseUrl: dodoBase, isTest } = dodoConfig()
  if (!apiKey || !productId) {
    sendJson(res, 503, { error: 'Dodo Payments is not configured yet.' })
    return
  }

  const body = await readJsonBody(req)
  if (!body) {
    sendJson(res, 400, { error: 'Invalid JSON request.' })
    return
  }

  const parsed = sanitizeAdInput(body)
  if (!parsed.ok) {
    sendJson(res, 400, { error: parsed.error })
    return
  }
  const { slotId, title, tagline, targetUrl, iconUrl } = parsed.value

  const sbHeaders = secretKey
    ? {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      }
    : null

  const nowIso = new Date().toISOString()
  const reservedUntil = new Date(Date.now() + 5 * 60 * 1000).toISOString()

  if (sbUrl && sbHeaders) {
    const lockFilter = `id=eq.${encodeURIComponent(slotId)}&or=(status.eq.available,and(status.eq.pending,reserved_until.lt.${nowIso}),and(status.eq.pending,reserved_until.is.null),and(status.eq.active,expires_at.lt.${nowIso}))`
    const lockRes = await fetch(`${sbUrl}/rest/v1/ad_slots?${lockFilter}`, {
      method: 'PATCH',
      headers: { ...sbHeaders, Prefer: 'return=representation' },
      body: JSON.stringify({
        status: 'pending',
        title,
        tagline,
        target_url: targetUrl,
        icon_url: iconUrl,
        reserved_until: reservedUntil,
        updated_at: nowIso,
      }),
    })
    if (!lockRes.ok) {
      sendJson(res, 502, { error: 'Could not reserve ad spot.' })
      return
    }
    const locked = (await lockRes.json()) as AdSlotRow[]
    if (locked.length === 0) {
      sendJson(res, 409, { error: 'This ad spot is currently reserved or active. Pick another spot.' })
      return
    }
  } else if (!isTest) {
    sendJson(res, 503, { error: 'Add SUPABASE_SECRET_KEY in Vercel environment variables.' })
    return
  } else {
    const devRows = readDevSlots()
    const existing = devRows[slotId]
    if (existing && effectiveSlotStatus(existing) !== 'available') {
      sendJson(res, 409, { error: 'This ad spot is currently reserved or active. Pick another spot.' })
      return
    }
    writeDevSlot({
      id: slotId,
      status: 'pending',
      title,
      tagline,
      target_url: targetUrl,
      icon_url: iconUrl,
      reserved_until: reservedUntil,
      expires_at: null,
    })
  }

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'www.builtwhilebroke.tech')
    .split(',')[0]
    .trim()
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1')
  const fwdProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim()
  const proto = fwdProto || (isLocal ? 'http' : 'https')
  const origin = `${proto}://${host}`
  const rawPath = typeof body.returnPath === 'string' ? body.returnPath.trim() : '/'
  const safePath = rawPath.startsWith('/') && !rawPath.startsWith('//')
    ? rawPath.split('?')[0].split('#')[0] || '/'
    : '/'

  try {
    const dodoRes = await fetch(`${dodoBase}/checkouts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product_cart: [{ product_id: productId, quantity: 1 }],
        return_url: `${origin}${safePath}?ad=success&slot=${encodeURIComponent(slotId)}`,
        metadata: { slot_id: slotId },
      }),
    })

    if (!dodoRes.ok) {
      await releasePendingSlot(slotId, sbUrl, secretKey, isTest)
      sendJson(res, 502, { error: 'Payment checkout session could not be created.' })
      return
    }

    const session = (await dodoRes.json()) as { checkout_url?: string; session_id?: string }
    if (!session.checkout_url) {
      await releasePendingSlot(slotId, sbUrl, secretKey, isTest)
      sendJson(res, 502, { error: 'Missing checkout URL from payment provider.' })
      return
    }

    sendJson(res, 200, { checkoutUrl: session.checkout_url, sessionId: session.session_id ?? null })
  } catch {
    await releasePendingSlot(slotId, sbUrl, secretKey, isTest)
    sendJson(res, 502, { error: 'Failed to reach payment provider.' })
  }
}
