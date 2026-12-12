import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const HOST = 'www.builtwhilebroke.tech'
const KEY = '8f3c2a1d9e4b7062f1a9c3e5d7b81024'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const DIST_SITEMAP = join(process.cwd(), 'dist', 'sitemap.xml')
const BATCH_SIZE = 10000

async function main() {
  const xml = await readFile(DIST_SITEMAP, 'utf8')
  const locs = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1].trim()).filter(Boolean)
  if (locs.length === 0) {
    console.error('indexnow: no <loc> URLs found in dist/sitemap.xml')
    process.exitCode = 1
    return
  }

  if (process.argv.includes('--dry-run')) {
    console.log(`indexnow dry-run: ${locs.length} URLs ready for ${HOST} (key ${KEY_LOCATION})`)
    return
  }

  for (let i = 0; i < locs.length; i += BATCH_SIZE) {
    const batch = locs.slice(i, i + BATCH_SIZE)
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList: batch,
      }),
    })
    console.log(`indexnow batch ${Math.floor(i / BATCH_SIZE) + 1}: HTTP ${res.status} (${batch.length} URLs)`)
    if (!res.ok) {
      const body = await res.text()
      console.error(body)
      process.exitCode = 1
    }
  }
}

void main()
