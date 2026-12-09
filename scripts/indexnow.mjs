/**
 * Submit indexable URLs from dist/sitemap.xml to IndexNow.
 * Usage: INDEXNOW_KEY=<your-key> node scripts/indexnow.mjs
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE_URL } from '../src/lib/seo/site.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const KEY = process.env.INDEXNOW_KEY

if (!KEY) {
  console.error('Set INDEXNOW_KEY to submit URLs to IndexNow.')
  process.exit(1)
}

const xml = await readFile(join(ROOT, 'dist', 'sitemap.xml'), 'utf8')
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const host = new URL(SITE_URL).host

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key: KEY,
    keyLocation: `${SITE_URL}/${KEY}.txt`,
    urlList: urls.slice(0, 10000),
  }),
})

console.log(`IndexNow status: ${res.status} (${urls.length} URLs)`)
if (!res.ok) process.exit(1)
