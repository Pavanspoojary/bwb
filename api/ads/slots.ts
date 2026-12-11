import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  AD_PRICE_MONTHLY_USD,
  AD_SLOT_IDS,
  toPublicSlot,
  type AdSlotRow,
  type PublicAdSlot,
} from '../../src/lib/ads.ts'
import { dodoConfig, readDevSlots, supabaseConfig } from './_lib.ts'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.statusCode = 405
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  const { url, anonKey, secretKey } = supabaseConfig()
  const { isTest } = dodoConfig()
  const useDevCache = !secretKey && isTest

  const byId = new Map<string, PublicAdSlot>()

  if (url && anonKey) {
    try {
      const response = await fetch(
        `${url}/rest/v1/ad_slots?select=id,status,title,tagline,target_url,icon_url,reserved_until,expires_at`,
        {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
          },
        },
      )

      if (response.ok) {
        const rows = (await response.json()) as AdSlotRow[]
        for (const row of rows) {
          const slot = toPublicSlot(row)
          if (slot) byId.set(slot.id, slot)
        }
      }
    } catch {
      // Fall through to dev cache / empty slots
    }
  }

  if (useDevCache) {
    const devRows = readDevSlots()
    for (const row of Object.values(devRows)) {
      const slot = toPublicSlot(row)
      if (slot && slot.status !== 'available') {
        byId.set(slot.id, slot)
      }
    }
  }

  const slots = AD_SLOT_IDS.map(
    (id) =>
      byId.get(id) ?? {
        id,
        status: 'available' as const,
        title: null,
        tagline: null,
        targetUrl: null,
        iconUrl: null,
        expiresAt: null,
      },
  )
  res.setHeader('Cache-Control', 'no-store')
  sendJson(res, 200, { slots, priceMonthlyUsd: AD_PRICE_MONTHLY_USD })
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}
