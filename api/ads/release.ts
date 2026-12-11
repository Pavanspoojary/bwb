import type { IncomingMessage, ServerResponse } from 'node:http'
import { isValidSlotId, sanitizeAdInput, toPublicSlot, type AdSlotRow } from '../../src/lib/ads.ts'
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

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  const body = await readJsonBody(req)
  if (!body) {
    sendJson(res, 400, { error: 'Invalid JSON request.' })
    return
  }

  const slotId = typeof body.slotId === 'string' ? body.slotId.trim() : ''
  if (!isValidSlotId(slotId)) {
    sendJson(res, 400, { error: 'Invalid ad slot.' })
    return
  }

  const { url: sbUrl, secretKey } = supabaseConfig()
  const { apiKey, baseUrl: dodoBase, isTest } = dodoConfig()
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
  const paymentId = typeof body.paymentId === 'string' ? body.paymentId.trim() : ''

  // Self-heal: if user actually paid before navigating back, activate instead of releasing
  if (apiKey && (sessionId || paymentId)) {
    const verified = await verifyDodoPayment(dodoBase, apiKey, { sessionId, paymentId })
    if (verified.ok) {
      let existingRow: AdSlotRow | undefined = isTest ? readDevSlots()[slotId] : undefined
      if (sbUrl && secretKey) {
        const cur = await fetch(
          `${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}&select=id,status,title,tagline,target_url,icon_url,reserved_until,expires_at`,
          { headers: { apikey: secretKey, Authorization: `Bearer ${secretKey}` } },
        ).catch(() => null)
        if (cur?.ok) {
          const rows = (await cur.json()) as AdSlotRow[]
          existingRow = rows[0]
        }
      }

      const candidate =
        body.title && body.targetUrl
          ? body
          : {
              slotId,
              title: existingRow?.title ?? '',
              tagline: existingRow?.tagline ?? '',
              targetUrl: existingRow?.target_url ?? '',
              iconUrl: existingRow?.icon_url ?? '',
            }
      const checked = sanitizeAdInput(candidate)
      if (checked.ok) {
        const now = new Date()
        const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
        const activeRow: AdSlotRow = {
          id: slotId,
          status: 'active',
          title: checked.value.title,
          tagline: checked.value.tagline,
          target_url: checked.value.targetUrl,
          icon_url: checked.value.iconUrl,
          reserved_until: null,
          expires_at: expiresAt,
        }
        if (sbUrl && secretKey) {
          await fetch(`${sbUrl}/rest/v1/ad_slots?id=eq.${encodeURIComponent(slotId)}`, {
            method: 'PATCH',
            headers: {
              apikey: secretKey,
              Authorization: `Bearer ${secretKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              status: 'active',
              title: activeRow.title,
              tagline: activeRow.tagline,
              target_url: activeRow.target_url,
              icon_url: activeRow.icon_url,
              reserved_until: null,
              expires_at: expiresAt,
              dodo_payment_id: verified.paymentId,
              dodo_subscription_id: verified.subscriptionId,
              updated_at: now.toISOString(),
            }),
          }).catch(() => undefined)
        } else if (isTest) {
          writeDevSlot(activeRow)
        }
        sendJson(res, 200, { ok: true, activated: true, slot: toPublicSlot(activeRow) })
        return
      }
    }
  }

  const row = await releasePendingSlot(slotId, sbUrl, secretKey, isTest)
  sendJson(res, 200, { ok: true, released: true, slot: row ? toPublicSlot(row) : null })
}
