/**
 * SEO contract tests.
 *
 * These run over every one of the live conversion pairs, not a sample: each
 * pair must resolve to its own page, indexable pages must have unique titles,
 * descriptions and canonicals, the sitemap must match the indexable set exactly,
 * and every page must be reachable from the home page by following links.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import {
  CATEGORY_SLUGS,
  DATA_TOOLS_SEO,
  DESIGN_TOOLS_SEO,
  DEVICE_TOOLS_SEO,
  DEV_TOOLS_SEO,
  FINANCE_TOOLS_SEO,
  ID_TOOLS_SEO,
  IMAGE_TOOLS_SEO,
  MEDIA_TOOLS_SEO,
  PDF_TOOLS_SEO,
  PRIVACY_TOOLS_SEO,
  TEXT_TOOLS_SEO,
  LIVE_FORMATS,
  PAIRS,
  PAIRS_BY_CATEGORY,
  allPages,
  categoryPath,
  formatPath,
  isIndexablePair,
  normalizePath,
  pageFor,
  pairPath,
} from '../src/lib/seo/pages.ts'
import { headFor, headHtml } from '../src/lib/seo/meta.ts'
import { llmsFullTxt, llmsTxt, outputMarkdownPathFor, outputPathFor, renderDocument, renderMarkdown, robotsTxt, sitemapXml } from '../scripts/prerender.mjs'
import { FILE_CATEGORIES, formatLabel } from '../src/lib/converters/file-formats.ts'

const PAGES = allPages()
const BY_PATH = new Map(PAGES.map((page) => [page.path, page]))
const INDEXABLE = PAGES.filter((page) => page.indexable)

test('the page graph covers home, index, vectorizer, devices, idTools, privacyTools, categories, formats, pairs, about and privacy', () => {
  const kinds = new Set(PAGES.map((page) => page.kind))
  for (const kind of ['home', 'index', 'vectorizer', 'devices', 'idTools', 'privacyTools', 'tools', 'pdfTools', 'imageTools', 'mediaTools', 'financeTools', 'textTools', 'designTools', 'dataTools', 'category', 'format', 'pair', 'about', 'privacy', 'advertise']) {
    assert.ok(kinds.has(kind), `missing ${kind} page kind`)
  }
  assert.equal(PAGES.length, 1 + 1 + 1 + 1 + DEVICE_TOOLS_SEO.length + 1 + ID_TOOLS_SEO.length + 1 + PRIVACY_TOOLS_SEO.length + 1 + DEV_TOOLS_SEO.length + 1 + PDF_TOOLS_SEO.length + 1 + IMAGE_TOOLS_SEO.length + 1 + MEDIA_TOOLS_SEO.length + 1 + FINANCE_TOOLS_SEO.length + 1 + TEXT_TOOLS_SEO.length + 1 + DESIGN_TOOLS_SEO.length + 1 + DATA_TOOLS_SEO.length + FILE_CATEGORIES.length + LIVE_FORMATS.length + PAIRS.length + 4)
  assert.equal(new Set(PAGES.map((page) => page.path)).size, PAGES.length, 'duplicate page paths')
  assert.equal(new Set(PAGES.map((page) => outputPathFor(page.path))).size, PAGES.length, 'two routes write the same file')
  for (const category of FILE_CATEGORIES) {
    assert.ok(BY_PATH.has(categoryPath(category)), `missing ${category} hub`)
    assert.ok(CATEGORY_SLUGS[category])
  }
  for (const ext of LIVE_FORMATS) assert.ok(BY_PATH.has(formatPath(ext)), `missing format page for ${ext}`)
})

test('every live conversion pair resolves to its own page', () => {
  for (const pair of PAIRS) {
    const path = pairPath(pair.source, pair.target)
    const page = pageFor(path)
    assert.equal(page.kind, 'pair', `${path} did not resolve to a pair page`)
    assert.equal(page.path, path)
    assert.equal(page.pair?.source, pair.source, `${path} source mismatch`)
    assert.equal(page.pair?.target, pair.target, `${path} target mismatch`)
    assert.ok(page.title.includes(formatLabel(pair.source)), `${path} title omits the source format`)
    assert.ok(page.title.includes(formatLabel(pair.target)), `${path} title omits the target format`)
    assert.ok(page.h1.includes(formatLabel(pair.source)) && page.h1.includes(formatLabel(pair.target)), `${path} h1`)
    assert.ok(page.description.startsWith('Convert '), `${path} description`)
  }
})

test('indexable pages have unique, well-sized titles, descriptions and canonicals', () => {
  const titles = new Map()
  const descriptions = new Map()
  const canonicals = new Map()

  for (const page of INDEXABLE) {
    const head = headFor(page)
    assert.ok(page.title.length >= 20 && page.title.length <= 70, `${page.path} title length ${page.title.length}`)
    assert.ok(page.description.length >= 70 && page.description.length <= 160, `${page.path} description length ${page.description.length}`)
    assert.ok(page.h1.trim().length > 0, `${page.path} has no h1`)
    assert.ok(page.intro.length > 0, `${page.path} has no intro copy`)
    assert.ok(!page.description.endsWith('…'), `${page.path} description is cut mid-sentence`)

    assert.ok(!titles.has(page.title), `${page.path} reuses the title of ${titles.get(page.title)}`)
    assert.ok(!descriptions.has(page.description), `${page.path} reuses the description of ${descriptions.get(page.description)}`)
    assert.ok(!canonicals.has(head.canonical), `${page.path} reuses the canonical of ${canonicals.get(head.canonical)}`)
    titles.set(page.title, page.path)
    descriptions.set(page.description, page.path)
    canonicals.set(head.canonical, page.path)

    assert.match(head.canonical, /^https?:\/\/[^/]+\//, `${page.path} canonical is not absolute`)
    assert.ok(head.canonical.endsWith(page.path), `${page.path} canonical does not match the route`)
    assert.match(head.robots, /^index,follow/)
  }
})

test('long-tail pairs are noindex but still have a full page', () => {
  const longTail = PAIRS.filter((pair) => !isIndexablePair(pair))
  assert.ok(longTail.length > 1000, 'expected a long tail of niche pairs')
  for (const pair of longTail) {
    const page = pageFor(pairPath(pair.source, pair.target))
    assert.equal(page.indexable, false, `${page.path} should be noindex`)
    assert.equal(headFor(page).robots, 'noindex,follow')
    assert.ok(page.faqs.length >= 4)
    assert.ok(page.steps.length >= 3)
  }
})

test('every pair page links to its category and both format pages', () => {
  for (const pair of PAIRS) {
    const page = pageFor(pairPath(pair.source, pair.target))
    const hrefs = new Set(page.links.map((link) => link.href))
    assert.ok(hrefs.has(categoryPath(pair.category)), `${page.path} does not link to its category`)
    assert.ok(hrefs.has(formatPath(pair.source)), `${page.path} does not link to the ${pair.source} format page`)
    assert.ok(hrefs.has(formatPath(pair.target)), `${page.path} does not link to the ${pair.target} format page`)
    assert.ok(hrefs.has('/converter/'), `${page.path} does not link back to the converter index`)
  }
})

test('every live format page lists the conversions for that format', () => {
  for (const ext of LIVE_FORMATS) {
    const page = BY_PATH.get(formatPath(ext))
    const hrefs = new Set(page.links.map((link) => link.href))
    for (const pair of PAIRS) {
      if (pair.source === ext || pair.target === ext) assert.ok(hrefs.has(pairPath(pair.source, pair.target)), `${ext} page misses ${pair.slug}`)
    }
    assert.ok(page.faqs.length >= 4, `${ext} page has too few FAQs`)
    assert.ok(page.description.length <= 160)
  }
})

test('the sitemap contains exactly the indexable pages', () => {
  const xml = sitemapXml(PAGES)
  const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((match) => match[1])
  assert.equal(locs.length, INDEXABLE.length)
  assert.equal(new Set(locs).size, locs.length, 'duplicate sitemap URLs')
  for (const page of INDEXABLE) assert.ok(locs.some((loc) => loc.endsWith(page.path)), `${page.path} missing from sitemap`)
  for (const page of PAGES.filter((entry) => !entry.indexable)) {
    assert.ok(!locs.some((loc) => loc.endsWith(page.path) && page.path !== '/'), `${page.path} must not be in the sitemap`)
  }
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/)

  const robots = robotsTxt()
  assert.match(robots, /Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/)
  assert.match(robots, /User-agent: \*/)
  assert.match(robots, /Content-Signal: ai-train=yes, search=yes, ai-input=yes/)
  assert.match(robots, /User-agent: OAI-SearchBot/)
  assert.match(robots, /User-agent: PerplexityBot/)
  assert.match(robots, /User-agent: Claude-SearchBot/)
  assert.match(robots, /llms\.txt/)
})

test('llms.txt and llms-full.txt summarise all four suites for AI crawlers', () => {
  const text = llmsTxt(PAGES)
  assert.match(text, /^# BuiltWhileBroke/)
  assert.match(text, /## Core Suites/)
  assert.match(text, /## Device Testing Suite/)
  assert.match(text, /## ID & Exam Prep Suite/)
  assert.match(text, /## Privacy & Security Suite/)
  assert.match(text, /## Popular File Conversions/)
  assert.match(text, /zero uploads/i)
  assert.match(text, /llms-full\.txt/)
  assert.ok(text.split('\n').length > 40)

  const full = llmsFullTxt(PAGES)
  assert.match(full, /^# BuiltWhileBroke — Complete Reference/)
  assert.match(full, /AES-256-GCM/)
  assert.match(full, /\/devices\//)
  assert.match(full, /\/id-tools\//)
  assert.match(full, /\/privacy-tools\//)

  const homeMd = renderMarkdown(BY_PATH.get('/'))
  assert.match(homeMd, /^# /)
  assert.match(homeMd, /Canonical: https?:\/\//)
  assert.ok(outputMarkdownPathFor('/').endsWith('index.md'))
})

test('head tags carry the right structured data per page kind', () => {
  const home = headFor(BY_PATH.get('/'))
  const webSite = home.jsonLd.find((schema) => schema['@type'] === 'WebSite')
  assert.ok(webSite)
  assert.equal(webSite.potentialAction['@type'], 'SearchAction')
  assert.ok(home.jsonLd.some((schema) => schema['@type'] === 'Organization'))
  assert.ok(home.jsonLd.some((schema) => schema['@type'] === 'WebApplication'))
  assert.ok(home.jsonLd.some((schema) => schema['@type'] === 'ItemList'))
  assert.equal(home.jsonLd.some((schema) => schema['@type'] === 'FAQPage'), false)

  const converterIndex = headFor(pageFor('/converter/'))
  assert.ok(converterIndex.jsonLd.some((schema) => schema['@type'] === 'WebApplication'))
  assert.ok(converterIndex.jsonLd.some((schema) => schema['@type'] === 'ItemList'))
  assert.ok(converterIndex.jsonLd.some((schema) => schema['@type'] === 'FAQPage'))

  const homeHtml = headHtml(home)
  assert.match(homeHtml, /og\.png/)
  assert.match(homeHtml, /og:image:width" content="1200"/)
  assert.match(homeHtml, /og:image:height" content="630"/)

  const pair = headFor(pageFor('/convert/png-to-jpg/'))
  assert.equal(pair.type, 'website')
  assert.ok(pair.jsonLd.some((schema) => schema['@type'] === 'WebApplication'))
  assert.ok(pair.jsonLd.some((schema) => schema['@type'] === 'BreadcrumbList'))
  assert.ok(pair.jsonLd.some((schema) => schema['@type'] === 'FAQPage'))
  const faq = pair.jsonLd.find((schema) => schema['@type'] === 'FAQPage')
  assert.ok(faq.mainEntity.length >= 4)

  const devices = headFor(pageFor('/devices/'))
  assert.equal(devices.jsonLd.find((s) => s['@type'] === 'WebApplication')?.applicationSubCategory, 'Hardware diagnostics')
  const privacy = headFor(pageFor('/privacy-tools/'))
  assert.equal(privacy.jsonLd.find((s) => s['@type'] === 'WebApplication')?.applicationCategory, 'SecurityApplication')

  const category = headFor(pageFor('/converter/images/'))
  assert.ok(category.jsonLd.some((schema) => schema['@type'] === 'ItemList'))
  assert.ok(BY_PATH.get('/converter/images/').facts.length >= 4)
  assert.equal(PAIRS_BY_CATEGORY.image.length > 0, true)
})

test('unknown and legacy URLs resolve safely', () => {
  assert.equal(pageFor('/convert/png-to-docx/').kind, 'notFound')
  assert.equal(pageFor('/format/not-a-format/').kind, 'notFound')
  assert.equal(pageFor('/converter/nope/').kind, 'notFound')
  assert.equal(pageFor('/convert/png-to-jpg/').kind, 'pair')
  assert.equal(pageFor('/convert/png-to-jpg').kind, 'pair')
  assert.equal(pageFor('/CONVERT/PNG-TO-JPG/').kind, 'pair')
  assert.equal(pageFor('/').kind, 'home')
  assert.equal(normalizePath('/convert//png-to-jpg'), '/convert/png-to-jpg/')
})

test('every indexable page is reachable from the home page by following links', () => {
  const seen = new Set(['/'])
  const queue = ['/']
  while (queue.length) {
    const path = queue.shift()
    const page = BY_PATH.get(path)
    if (!page) continue
    for (const link of page.links) {
      if (seen.has(link.href)) continue
      if (!BY_PATH.has(link.href)) continue
      seen.add(link.href)
      queue.push(link.href)
    }
  }
  const orphans = INDEXABLE.filter((page) => !seen.has(page.path))
  assert.deepEqual(orphans.map((page) => page.path), [], 'indexable pages with no internal link path')
})


test('JPEG aliases resolve in both directions, and JSON can exchange data with every workbook output', () => {
  for (const ext of ['jpeg', 'jpe', 'jfif']) {
    assert.equal(pageFor(`/format/${ext}/`).path, '/format/jpg/')
    assert.equal(pageFor(`/convert/${ext}-to-png/`).path, '/convert/jpg-to-png/')
    assert.equal(pageFor(`/convert/png-to-${ext}/`).path, '/convert/png-to-jpg/')
  }
  for (const ext of ['xls', 'xlsx', 'xlsb', 'ods', 'fods', 'slk', 'dif', 'dbf']) {
    assert.equal(pageFor(`/convert/json-to-${ext}/`).kind, 'pair')
    assert.equal(pageFor(`/convert/${ext}-to-json/`).kind, 'pair')
  }
})


test('the home page declares one square PNG favicon for Search', async () => {
  const entry = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const icon = await readFile(new URL('../public/search-favicon.png', import.meta.url))
  for (const html of [entry, renderDocument(pageFor('/'), entry)]) {
    const links = html.match(/<link rel="icon"[^>]+>/g)
    assert.equal(links.length, 1)
    assert.match(links[0], /type="image\/png" sizes="96x96" href="\/search-favicon\.png"/)
  }
  assert.equal(icon.subarray(12, 16).toString(), 'IHDR')
  assert.equal(icon.readUInt32BE(16), 96)
  assert.equal(icon.readUInt32BE(20), 96)
})

test('expansion tools and intent preset pages resolve with presets and IndexNow key', async () => {
  const newRoutes = [
    '/tools/svg-to-jsx/',
    '/tools/utm-url-builder/',
    '/pdf-tools/crop-pdf/',
    '/pdf-tools/flatten-pdf/',
    '/image-tools/transparent-png/',
    '/image-tools/color-palette/',
    '/media-tools/compress-video/',
    '/media-tools/mute-video/',
    '/finance-tools/percentage-calculator/',
    '/finance-tools/compound-interest/',
  ]
  for (const route of newRoutes) {
    const p = pageFor(route)
    assert.notEqual(p.kind, 'notFound', `${route} must exist`)
    assert.equal(p.indexable, true, `${route} must be indexable`)
  }

  assert.equal(pageFor('/id-tools/upsc-photo-resizer/').idTool, 'passport-photo')
  assert.equal(pageFor('/id-tools/upsc-photo-resizer/').preset?.presetId, 'upsc')
  assert.equal(pageFor('/id-tools/ssc-photo-signature/').preset?.targetKb, 45)
  assert.equal(pageFor('/id-tools/us-visa-photo/').preset?.presetId, 'us')
  assert.equal(pageFor('/pdf-tools/compress-pdf-under-100kb/').pdfTool, 'compress-pdf')
  assert.equal(pageFor('/pdf-tools/compress-pdf-under-100kb/').preset?.targetKb, 100)
  assert.equal(pageFor('/pdf-tools/compress-pdf-under-200kb/').preset?.targetKb, 200)
  assert.equal(pageFor('/image-tools/compress-image-under-50kb/').imageTool, 'compress-image')
  assert.equal(pageFor('/image-tools/compress-image-under-50kb/').preset?.targetKb, 50)
  assert.equal(pageFor('/image-tools/compress-image-under-100kb/').preset?.targetKb, 100)
  assert.equal(pageFor('/media-tools/compress-video-for-discord/').mediaTool, 'compress-video')
  assert.equal(pageFor('/media-tools/compress-video-for-discord/').preset?.targetMb, 8)
  assert.equal(pageFor('/media-tools/compress-video-for-whatsapp/').preset?.targetMb, 16)

  const llms = llmsTxt(PAGES)
  assert.match(llms, /\/pdf-tools\/crop-pdf\//)
  assert.match(llms, /\/tools\/svg-to-jsx\//)
  assert.match(llms, /\/media-tools\/compress-video\//)
  const full = llmsFullTxt(PAGES)
  assert.match(full, /12 local-first PDF tools/)
  assert.match(full, /20 browser-native developer/)

  const keyFile = await readFile(new URL('../public/8f3c2a1d9e4b7062f1a9c3e5d7b81024.txt', import.meta.url), 'utf8')
  assert.equal(keyFile.trim(), '8f3c2a1d9e4b7062f1a9c3e5d7b81024')
  assert.equal(pageFor('/advertise/').kind, 'advertise')
  assert.equal(pageFor('/advertise/').indexable, true)
})

test('each new page is indexable and linked from its suite', () => {
  const pages = PAGES
  for (const route of [
    'converter/multi-format-image', 'pdf-tools/scan-cleanup', 'image-tools/contact-sheet',
    'media-tools/audio-joiner', 'devices/video-call-test', 'id-tools/application-checklist',
    'privacy-tools/url-cleaner', 'tools/json-compare', 'finance-tools/quotation-generator',
    'text-tools/text-splitter', 'design-tools/css-grid-generator', 'data-tools/csv-joiner',
  ]) {
    const path = '/' + route + '/'
    const page = pageFor(path)
    assert.ok(page.indexable && page.path === path, path)
    assert.ok(pages.some(p => p.path === path && p.indexable))
    assert.ok(headFor(page).canonical.endsWith(path))
    assert.ok(pageFor('/' + route.split('/')[0] + '/').links.some(link => link.href === path), path)
  }
})
