import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { effectiveSlotStatus, sanitizeAdInput, toPublicSlot } from '../src/lib/ads.ts'
import { readJsonBody, verifyDodoWebhookSignature } from '../api/ads/_lib.ts'

test('sanitizeAdInput validates slot, brand, tagline, and https URLs', () => {
  const ok = sanitizeAdInput({
    slotId: 'left-1',
    title: '  Acme Dev  ',
    tagline: 'Fast local tools for teams',
    targetUrl: 'https://acme.dev/tools',
    iconUrl: 'https://acme.dev/icon.png',
  })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.value.slotId, 'left-1')
    assert.equal(ok.value.title, 'Acme Dev')
    assert.equal(ok.value.targetUrl, 'https://acme.dev/tools')
  }

  const badUrl = sanitizeAdInput({
    slotId: 'right-2',
    title: 'Acme',
    tagline: 'Great tagline here',
    targetUrl: 'javascript:alert(1)',
  })
  assert.equal(badUrl.ok, false)

  const badSlot = sanitizeAdInput({
    slotId: 'center-9',
    title: 'Acme',
    tagline: 'Great tagline here',
    targetUrl: 'https://acme.dev',
  })
  assert.equal(badSlot.ok, false)

  const blockedBrand = sanitizeAdInput({
    slotId: 'left-1',
    title: 'Free Porn Hub',
    tagline: 'Watch videos',
    targetUrl: 'https://example.com',
  })
  assert.equal(blockedBrand.ok, false)

  const blockedObfuscated = sanitizeAdInput({
    slotId: 'left-1',
    title: 'Acme',
    tagline: 'Best s3x and p0rn tools',
    targetUrl: 'https://example.com',
  })
  assert.equal(blockedObfuscated.ok, false)

  const blockedDomain = sanitizeAdInput({
    slotId: 'left-1',
    title: 'Creator',
    tagline: 'Subscribe now',
    targetUrl: 'https://onlyfans.com/creator',
  })
  assert.equal(blockedDomain.ok, false)

  const safeWords = sanitizeAdInput({
    slotId: 'left-1',
    title: 'AssetKit Classic',
    tagline: 'Analytics for SaaS teams',
    targetUrl: 'https://assetkit.dev',
  })
  assert.equal(safeWords.ok, true)
})

test('effectiveSlotStatus releases expired pending and active slots back to available', () => {
  const now = Date.parse('2026-12-11T12:00:00Z')
  assert.equal(
    effectiveSlotStatus(
      {
        id: 'left-1',
        status: 'pending',
        title: 'Test',
        tagline: 'Test tag',
        target_url: 'https://example.com',
        icon_url: null,
        reserved_until: '2026-12-11T11:59:00Z',
        expires_at: null,
      },
      now,
    ),
    'available',
  )

  const active = toPublicSlot(
    {
      id: 'right-1',
      status: 'active',
      title: 'Sponsor Co',
      tagline: 'Privacy first',
      target_url: 'https://sponsor.example',
      icon_url: null,
      reserved_until: null,
      expires_at: '2027-01-10T12:00:00Z',
    },
    now,
  )
  assert.equal(active?.status, 'active')
  assert.equal(active?.title, 'Sponsor Co')
})

test('verifyDodoWebhookSignature validates Standard Webhooks HMAC-SHA256 signatures', () => {
  const secretRaw = Buffer.from('test_dodo_webhook_secret_key_32b')
  const secret = `whsec_${secretRaw.toString('base64')}`
  const msgId = 'msg_12345'
  const ts = String(Math.floor(Date.now() / 1000))
  const body = JSON.stringify({ type: 'payment.succeeded', data: { metadata: { slot_id: 'left-1' } } })
  const sig = createHmac('sha256', secretRaw).update(`${msgId}.${ts}.${body}`).digest('base64')

  assert.equal(
    verifyDodoWebhookSignature(
      body,
      {
        'webhook-id': msgId,
        'webhook-timestamp': ts,
        'webhook-signature': `v1,${sig}`,
      },
      secret,
    ),
    true,
  )

  assert.equal(
    verifyDodoWebhookSignature(
      body,
      {
        'webhook-id': msgId,
        'webhook-timestamp': ts,
        'webhook-signature': 'v1,invalid_signature',
      },
      secret,
    ),
    false,
  )
})

test('readJsonBody handles Vercel pre-parsed req.body and raw streams', async () => {
  const preParsed = await readJsonBody({ body: { slotId: 'left-1', title: 'Acme' } })
  assert.deepEqual(preParsed, { slotId: 'left-1', title: 'Acme' })

  const jsonStr = await readJsonBody({ body: '{"slotId":"right-2"}' })
  assert.deepEqual(jsonStr, { slotId: 'right-2' })

  const invalid = await readJsonBody({ body: '[1,2,3]' })
  assert.equal(invalid, null)
})
