import type { IncomingMessage, ServerResponse } from 'node:http'
import { effectiveSlotStatus, sanitizeAdInput, toPublicSlot, type AdSlotRow } from '../../src/lib/ads.ts'
import {
  dodoConfig,
  readDevSlots,
  readJsonBody,
  releasePendingSlot,
  sendJson,
  supabaseConfig,
  verifyDodoPayment,
  writeDevSlot,
} from './_lib.ts'

type DbSlotRow = AdSlotRow & { dodo_payment_id?: string | null }

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  const { url: sbUrl, secretKey } = supabaseConfig()
  const { apiKey, baseUrl: dodoBase, isTest } = dodoConfig()
  if (!apiKey) {
    sendJson(res, 503, { error: 'Dodo Payments is not configured yet.' })
    return
  }

  const body = await readJsonBody(req)
  if (!body) {
    sendJson(res, 400, { error: 'Invalid JSON request.' })
    return
  }

  const slotIdRaw = typeof body.slotId === 'string' ? body.slotId.trim() : ''
  let existingRow: DbSlotRow | undefined = isTest && slotIdRaw ? readDevSlots()[slotIdRaw] : undefined
  if (sbUrl && secretKey && slotIdRaw) {
    const existingRes = await fetch(
      `${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotIdRaw)}&select=id,status,title,tagline,target_url,icon_url,reserved_until,expires_at,dodo_payment_id`,
      {
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
        },
      },
    ).catch(() => null)
    if (existingRes?.ok) {
      const rows = (await existingRes.json()) as DbSlotRow[]
      existingRow = rows[0]
    }
  }
  const candidate: Record<string, unknown> =
    body.title && body.targetUrl
      ? body
      : {
          slotId: slotIdRaw,
          title: existingRow?.title ?? '',
          tagline: existingRow?.tagline ?? '',
          targetUrl: existingRow?.target_url ?? '',
          iconUrl: existingRow?.icon_url ?? '',
        }

  const parsed = sanitizeAdInput(candidate)
  if (!parsed.ok) {
    sendJson(res, 400, { error: parsed.error })
    return
  }

  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
  const paymentId = typeof body.paymentId === 'string' ? body.paymentId.trim() : ''
  if (!sessionId && !paymentId) {
    sendJson(res, 400, { error: 'Missing payment or checkout session ID.' })
    return
  }

  const verified = await verifyDodoPayment(dodoBase, apiKey, { sessionId, paymentId })
  if (!verified.ok) {
    if (verified.status === 'failed' || verified.status === 'cancelled') {
      const released = await releasePendingSlot(parsed.value.slotId, sbUrl, secretKey, isTest)
      sendJson(res, 402, {
        error: 'Checkout was cancelled or did not complete. Spot released.',
        released: true,
        slot: released ? toPublicSlot(released) : null,
      })
      return
    }
    sendJson(res, 402, { error: verified.error })
    return
  }

  const { slotId, title, tagline, targetUrl, iconUrl } = parsed.value
  if (
    existingRow &&
    effectiveSlotStatus(existingRow) === 'active' &&
    existingRow.dodo_payment_id &&
    verified.paymentId &&
    existingRow.dodo_payment_id !== verified.paymentId
  ) {
    sendJson(res, 409, { error: 'This ad spot is already occupied by another sponsor.' })
    return
  }

  const now = new Date()
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const row: AdSlotRow = {
    id: slotId,
    status: 'active',
    title,
    tagline,
    target_url: targetUrl,
    icon_url: iconUrl,
    reserved_until: null,
    expires_at: expiresAt,
  }

  if (sbUrl && secretKey) {
    const sbRes = await fetch(`${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}`, {
      method: 'PATCH',
      headers: {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        status: 'active',
        title,
        tagline,
        target_url: targetUrl,
        icon_url: iconUrl,
        reserved_until: null,
        expires_at: expiresAt,
        dodo_payment_id: verified.paymentId,
        dodo_subscription_id: verified.subscriptionId,
        updated_at: now.toISOString(),
      }),
    })
    if (!sbRes.ok) {
      sendJson(res, 502, { error: 'Payment verified, but database update failed.' })
      return
    }
  } else if (isTest) {
    writeDevSlot(row)
  } else {
    sendJson(res, 503, { error: 'Add SUPABASE_SECRET_KEY in Vercel environment variables.' })
    return
  }

  sendJson(res, 200, { ok: true, slot: toPublicSlot(row) })
}
