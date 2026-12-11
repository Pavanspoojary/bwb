import type { IncomingMessage, ServerResponse } from 'node:http'
import { isValidSlotId } from '../../src/lib/ads.ts'
import { dodoConfig, readBody, sendJson, supabaseConfig, verifyDodoWebhookSignature } from './_lib.ts'

export const config = {
  api: {
    bodyParser: false,
  },
}

interface DodoWebhookEvent {
  type?: string
  data?: {
    payment_id?: string
    subscription_id?: string
    metadata?: Record<string, unknown>
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  const rawBody = await readBody(req)
  const { webhookSecret } = dodoConfig()
  if (!verifyDodoWebhookSignature(rawBody, req.headers, webhookSecret)) {
    sendJson(res, 401, { error: 'Invalid webhook signature' })
    return
  }

  let event: DodoWebhookEvent
  try {
    event = JSON.parse(rawBody) as DodoWebhookEvent
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON payload' })
    return
  }

  const slotId = event.data?.metadata?.slot_id
  if (!isValidSlotId(slotId)) {
    sendJson(res, 200, { ignored: true })
    return
  }

  const { url: sbUrl, secretKey } = supabaseConfig()
  if (!sbUrl || !secretKey) {
    sendJson(res, 503, { error: 'Database secret key missing' })
    return
  }

  const headers = {
    apikey: secretKey,
    Authorization: `Bearer ${secretKey}`,
    'Content-Type': 'application/json',
  }

  const type = event.type || ''
  if (type === 'payment.succeeded' || type === 'subscription.active' || type === 'subscription.renewed') {
    const expiresAt = new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString()
    await fetch(`${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        status: 'active',
        reserved_until: null,
        expires_at: expiresAt,
        dodo_payment_id: event.data?.payment_id ?? null,
        dodo_subscription_id: event.data?.subscription_id ?? null,
        updated_at: new Date().toISOString(),
      }),
    })
  } else if (type === 'subscription.expired') {
    await fetch(`${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        status: 'available',
        title: null,
        tagline: null,
        target_url: null,
        icon_url: null,
        dodo_payment_id: null,
        dodo_subscription_id: null,
        reserved_until: null,
        expires_at: null,
        updated_at: new Date().toISOString(),
      }),
    })
  }

  sendJson(res, 200, { ok: true })
}
