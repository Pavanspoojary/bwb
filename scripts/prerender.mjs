/**
 * Static SEO prerender.
 *
 * Runs after `vite build`. Every route gets a real HTML file with its own
 * title, canonical, structured data and readable content, so crawlers that do
 * not execute JavaScript still see one focused page per converter. The SPA
 * bundle is included as usual and replaces `#root` on load.
 *
 * Also writes sitemap.xml (indexable routes only), robots.txt, llms.txt and a
 * 404 page.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { allPages, pageFor, TOOL_COUNTS } from '../src/lib/seo/pages.ts'
import { headFor, headHtml } from '../src/lib/seo/meta.ts'
import { CONVERSION_COUNT, formatLabel } from '../src/lib/converters/file-formats.ts'
import { SITE_NAME, SITE_URL } from '../src/lib/seo/site.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(ROOT, 'dist')

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const CRITICAL_CSS = `
    :root { color-scheme: dark; }
    :root[data-theme="light"] { color-scheme: light; --color-converter-ground: #f6f5f1; --color-converter-surface: #ffffff; --color-neutral-100: #1c1c1b; --color-neutral-400: #666660; --color-neutral-800: #e5e4dd; }
    body { margin: 0; background: var(--color-converter-ground, #0a0a0a); color: var(--color-neutral-100, #f4f3ef); font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .s-head { max-width: 72rem; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: 4rem; padding: 0 1.25rem; }
    @media (min-width: 640px) { .s-head { padding: 0 2rem; } }
    .s-brand { display: inline-flex; align-items: center; gap: .625rem; color: var(--color-neutral-100, #f4f3ef); font-weight: 500; font-size: 13.5px; letter-spacing: -.02em; text-decoration: none; }
    .s-menu { display: inline-flex; align-items: center; gap: .375rem; border: 1px solid var(--color-neutral-800, #262626); background: var(--color-converter-surface, #131313); color: #a3a39c; border-radius: 9999px; padding: .25rem .75rem; font-size: .75rem; font-weight: 500; text-decoration: none; }
    .s-shell { max-width: 52rem; margin: 0 auto; padding: 2rem 1.25rem 3rem; }
    .s-home { max-width: 64rem; margin: 0 auto; min-height: calc(100dvh - 4.5rem); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2rem; padding: 1.5rem 1.25rem; }
    .s-dial-grid { display: grid; gap: 2.5rem; align-items: center; justify-items: center; width: 100%; }
    @media (min-width: 1024px) { .s-dial-grid { grid-template-columns: auto 380px; justify-content: center; gap: 3.5rem; } }
    .s-dial { position: relative; width: min(276px, calc(100vw - 2rem)); aspect-ratio: 1; border-radius: 9999px; background: var(--color-converter-surface, #131313); box-shadow: 0 24px 60px rgba(0,0,0,.35); display: grid; place-items: center; }
    @media (min-width: 640px) { .s-dial { width: 340px; } }
    .s-hub { width: 34%; aspect-ratio: 1; border-radius: 9999px; background: var(--color-converter-ground, #0a0a0a); border: 1px solid var(--color-neutral-800, #262626); display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: .875rem; font-weight: 500; color: var(--color-neutral-100, #f4f3ef); }
    .s-panel { width: 100%; max-width: 24rem; }
    .s-eyebrow { display: flex; justify-content: space-between; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: #7c7c75; }
    .s-shell h1, .s-panel h1 { font-size: clamp(1.5rem, 4vw, 2.5rem); line-height: 1.08; letter-spacing: -.03em; font-weight: 500; margin: .5rem 0 .75rem; }
    .s-shell p, .s-shell li, .s-shell dd, .s-shell dt, .s-panel p { font-size: .875rem; line-height: 1.6; color: var(--color-neutral-400, #a3a39c); }
    .s-crumbs { font-size: .75rem; color: #7c7c75; margin-bottom: 1.25rem; }
    .s-crumbs a { color: #7c7c75; text-decoration: none; }
    .s-slot { margin: 1.5rem 0; border: 1px solid var(--color-neutral-800, #262626); border-radius: 1rem; padding: 2rem 1.25rem; text-align: center; color: #7c7c75; font-size: .875rem; background: var(--color-converter-surface, #131313); }
    .s-list { list-style: none; padding: 0; margin: 1.25rem 0 0; border-top: 1px solid var(--color-neutral-800, #262626); }
    .s-list a { display: flex; justify-content: space-between; padding: .65rem 0; border-bottom: 1px solid var(--color-neutral-800, #262626); color: var(--color-neutral-100, #f4f3ef); text-decoration: none; font-size: .875rem; font-weight: 500; }
    .s-info { margin-top: 2rem; border-top: 1px solid var(--color-neutral-800, #262626); padding-top: 1rem; width: 100%; max-width: 52rem; }
    .s-info > summary { cursor: pointer; font-size: .75rem; letter-spacing: .14em; text-transform: uppercase; color: #7c7c75; list-style: none; }
    .s-links { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: .25rem 1rem; }
    .s-links a { color: var(--color-neutral-400, #a3a39c); text-decoration: none; font-size: .875rem; }
    .s-fact { display: flex; justify-content: space-between; gap: 1rem; border-bottom: 1px solid var(--color-neutral-800, #262626); padding: .4rem 0; }
`

function staticHeader() {
  return `<header class="s-head">
      <a class="s-brand" href="/"><img src="/bwb-mark.svg" width="20" height="20" alt="" /> builtwhilebroke</a>
      <a class="s-menu" href="/converter/">Menu</a>
    </header>`
}

function staticFooter() {
  return ''
}

function crumbHtml(page) {
  if (page.crumbs.length === 0) return ''
  const items = [`<a href="/">Home</a>`, ...page.crumbs.map((crumb) => `<a href="${escapeHtml(crumb.href)}">${escapeHtml(crumb.label)}</a>`)]
  return `<nav class="s-crumbs" aria-label="Breadcrumb">${items.join(' / ')}</nav>`
}

function listHtml(items, ordered = false) {
  if (items.length === 0) return ''
  const tag = ordered ? 'ol' : 'ul'
  return `<${tag}>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</${tag}>`
}

function factsHtml(facts) {
  if (facts.length === 0) return ''
  return `<dl>${facts.map((fact) => `<div class="s-fact"><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd></div>`).join('')}</dl>`
}

function faqHtml(faqs) {
  if (faqs.length === 0) return ''
  return `<section><h2>Frequently asked questions</h2>${faqs
    .map((faq) => `<details><summary>${escapeHtml(faq.q)}</summary><p>${escapeHtml(faq.a)}</p></details>`)
    .join('')}</section>`
}

function linksHtml(page, limit) {
  if (page.links.length === 0) return ''
  return `<section><h2>${page.kind === 'pair' ? 'Related conversions' : 'Related tools'}</h2><ul class="s-links">${page.links
    .slice(0, limit)
    .map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`)
    .join('')}</ul></section>`
}

/** Readable markup inserted into #root before React mounts. */
export function renderBody(page, { compact = false } = {}) {
  if (page.kind === 'home') {
    const convLabel = `${CONVERSION_COUNT.toLocaleString('en-US')}+`
    return `${staticHeader()}<main class="s-home"><div class="s-panel"><h1>${escapeHtml(page.h1)}</h1><p>${escapeHtml(page.description)}</p><ul class="s-list"><li><a href="/converter/"><span>File Converter</span><span>${convLabel}</span></a></li><li><a href="/pdf-tools/"><span>PDF Toolkit</span><span>${TOOL_COUNTS['/pdf-tools/']} tools</span></a></li><li><a href="/image-tools/"><span>Image Toolkit</span><span>${TOOL_COUNTS['/image-tools/']} tools</span></a></li><li><a href="/media-tools/"><span>Media Toolkit</span><span>${TOOL_COUNTS['/media-tools/']} tools</span></a></li><li><a href="/devices/"><span>Device Testing</span><span>${TOOL_COUNTS['/devices/']} tools</span></a></li><li><a href="/id-tools/"><span>ID &amp; Exam Prep</span><span>${TOOL_COUNTS['/id-tools/']} tools</span></a></li><li><a href="/privacy-tools/"><span>Privacy &amp; Security</span><span>${TOOL_COUNTS['/privacy-tools/']} tools</span></a></li><li><a href="/tools/"><span>Developer &amp; Everyday Tools</span><span>${TOOL_COUNTS['/tools/']} tools</span></a></li><li><a href="/finance-tools/"><span>Finance &amp; Calculators</span><span>${TOOL_COUNTS['/finance-tools/']} tools</span></a></li><li><a href="/text-tools/"><span>Text &amp; Writing</span><span>${TOOL_COUNTS['/text-tools/']} tools</span></a></li><li><a href="/design-tools/"><span>Design &amp; CSS Studio</span><span>${TOOL_COUNTS['/design-tools/']} tools</span></a></li><li><a href="/data-tools/"><span>Data &amp; Sheets Studio</span><span>${TOOL_COUNTS['/data-tools/']} tools</span></a></li></ul></div><details class="s-info"><summary>Info</summary>${faqHtml(page.faqs)}${linksHtml(page, 80)}</details></main>`
  }

  const heading = page.pair
    ? `convert ${formatLabel(page.pair.source)} to ${formatLabel(page.pair.target)}`
    : page.format
      ? `convert ${formatLabel(page.format)}`
      : 'use this tool'
  const infoParts = [
    page.intro.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join(''),
  ]
  if (!compact) {
    if (page.steps.length) infoParts.push(`<section><h2>How to ${escapeHtml(heading)}</h2>${listHtml(page.steps, true)}</section>`)
    if (page.benefits.length) infoParts.push(`<section><h2>Benefits</h2>${listHtml(page.benefits)}</section>`)
    if (page.facts.length) infoParts.push(`<section><h2>At a glance</h2>${factsHtml(page.facts)}</section>`)
    infoParts.push(faqHtml(page.faqs))
  }
  infoParts.push(linksHtml(page, compact ? 20 : 60))

  const infoBlock = compact
    ? `<details class="s-info"><summary>Info</summary>${infoParts.join('')}</details>`
    : `<div class="s-info">${infoParts.join('')}</div>`

  return `${staticHeader()}<main class="s-shell">${crumbHtml(page)}<h1>${escapeHtml(page.h1)}</h1><div class="s-slot">Loading tool… <noscript>Enable JavaScript to use interactive browser tools.</noscript></div>${infoBlock}</main>${staticFooter()}`
}

function assetTags(template) {
  const head = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(template)?.[1] ?? ''
  const tags = Array.from(
    head.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="\/assets\/[^"]+"[^>]*>(?:<\/script>)?/gi)
  ).map((match) => match[0])
  return Array.from(new Set(tags)).join('\n    ')
}

export function renderDocument(page, template, { compact = false } = {}) {
  const head = headFor(page)
  const mdUrl = page.path === '/' ? `${SITE_URL}/index.md` : `${SITE_URL}${page.path}index.md`
  return `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/png" sizes="96x96" href="/search-favicon.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&family=Architects+Daughter&display=swap" rel="stylesheet" />
    <link rel="search" type="application/opensearchdescription+xml" title="BuiltWhileBroke" href="/opensearch.xml" />
    <link rel="alternate" type="text/markdown" href="${escapeHtml(mdUrl)}" />
    <link rel="alternate" type="text/plain" href="${SITE_URL}/llms.txt" title="LLMs.txt" />
    <meta name="theme-color" content="#0a0a0a" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="BuiltWhileBroke" />
    <script>try{if(localStorage.getItem('bwb-theme')==='light'){document.documentElement.setAttribute('data-theme','light');document.documentElement.classList.remove('dark')}}catch{}</script>
    ${headHtml(head, { minimal: compact })}
    <style>${CRITICAL_CSS}</style>
    ${assetTags(template)}
  </head>
  <body>
    <div id="root">${renderBody(page, { compact })}</div>
  </body>
</html>
`
}

export function renderMarkdown(page) {
  const lines = [
    `# ${page.h1}`,
    '',
    `> ${page.description}`,
    '',
    `- Canonical: ${SITE_URL}${page.path}`,
    `- Indexable: ${page.indexable ? 'yes' : 'no'}`,
    '',
  ]
  if (page.intro.length > 0) {
    lines.push(...page.intro, '')
  }
  if (page.steps.length > 0) {
    lines.push('## Steps', ...page.steps.map((s, i) => `${i + 1}. ${s}`), '')
  }
  if (page.benefits.length > 0) {
    lines.push('## Key Features', ...page.benefits.map((b) => `- ${b}`), '')
  }
  if (page.facts.length > 0) {
    lines.push('## Details', ...page.facts.map((f) => `- **${f.label}**: ${f.value}`), '')
  }
  if (page.faqs.length > 0) {
    lines.push('## FAQ', ...page.faqs.flatMap((f) => [`### ${f.q}`, f.a, '']))
  }
  if (page.links.length > 0) {
    lines.push('## Related Links', ...page.links.slice(0, 40).map((l) => `- [${l.label}](${SITE_URL}${l.href})`), '')
  }
  return lines.join('\n')
}

export function outputPathFor(path) {
  return path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html')
}

export function outputMarkdownPathFor(path) {
  return path === '/' ? join(DIST, 'index.md') : join(DIST, path, 'index.md')
}

export function sitemapXml(pages = allPages()) {
  const urls = pages
    .filter((page) => page.indexable)
    .map((page) => {
      const loc = `${SITE_URL}${page.path}`
      return `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${page.updated}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${page.priority.toFixed(1)}</priority>\n  </url>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function robotsTxt() {
  return `# ${SITE_NAME} — free, local-first browser toolkit
User-agent: *
Allow: /
Content-Signal: ai-train=yes, search=yes, ai-input=yes

# AI Search & Citation Crawlers
User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

# AI Training & Foundation Crawlers
User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Amazonbot
Allow: /

User-agent: Meta-ExternalAgent
Allow: /

User-agent: DuckAssistBot
Allow: /

User-agent: MistralAI-User
Allow: /

User-agent: YouBot
Allow: /

User-agent: CCBot
Allow: /

User-agent: Bingbot
Allow: /

# Long-tail converter pages use noindex,follow but remain crawlable.
# Machine-readable AI indexes: ${SITE_URL}/llms.txt and ${SITE_URL}/llms-full.txt
Sitemap: ${SITE_URL}/sitemap.xml
`
}

export function llmsTxt(pages = allPages()) {
  const indexable = pages.filter((page) => page.indexable)
  const categories = indexable.filter((page) => page.kind === 'category')
  const devices = indexable.filter((page) => page.kind === 'devices').slice(0, 12)
  const idTools = indexable.filter((page) => page.kind === 'idTools').slice(0, 10)
  const privacyTools = indexable.filter((page) => page.kind === 'privacyTools').slice(0, 10)
  const devTools = indexable.filter((page) => page.kind === 'tools').slice(0, 20)
  const pdfTools = indexable.filter((page) => page.kind === 'pdfTools').slice(0, 12)
  const imageTools = indexable.filter((page) => page.kind === 'imageTools').slice(0, 8)
  const mediaTools = indexable.filter((page) => page.kind === 'mediaTools').slice(0, 8)
  const financeTools = indexable.filter((page) => page.kind === 'financeTools').slice(0, 8)
  const textTools = indexable.filter((page) => page.kind === 'textTools').slice(0, 8)
  const designTools = indexable.filter((page) => page.kind === 'designTools').slice(0, 8)
  const dataTools = indexable.filter((page) => page.kind === 'dataTools').slice(0, 8)
  const pairs = indexable.filter((page) => page.kind === 'pair' && page.priority >= 0.8).slice(0, 30)
  const formats = indexable.filter((page) => page.kind === 'format').slice(0, 20)
  const line = (page) => `- [${page.h1}](${SITE_URL}${page.path}): ${page.description.slice(0, 140)}`
  return `# ${SITE_NAME}

> ${SITE_NAME} is a free, local-first browser toolkit with zero uploads — every tool runs client-side in your browser. It includes 12 suites: All-Type File Converter (${CONVERSION_COUNT.toLocaleString('en-US')}+ source-to-output conversions), PDF Toolkit (12 merge, split, compress, watermark, number, unlock, crop, flatten, organize, and sign tools), Image Toolkit (5 compress, crop, mockup, transparent PNG, and palette tools), Media Toolkit (6 trim, compress to MB, mute, GIF, audio extract, and converter tools), Device Testing Suite (10 hardware diagnostics), ID & Exam Prep Suite (8 passport, signature, and KB compression tools), Privacy & Security Suite (10 metadata, redaction, face blur, watermark, and AES-256 encryption tools), Developer & Everyday Tools (20 JSON, QR, diff, regex, hash, color, SVG/JSX, UTM builder, cron, schema, and UUID tools), Finance & Calculators (6 EMI, SIP, GST, freelance, percentage, and compound interest calculators), Text & Writing Tools (5 cleaner, case, slug, diff, and lorem tools), Design & CSS Studio (5 gradient, glass, contrast, wave, and clamp tools), and Data & Sheets Studio (4 CSV, chart, JSON, and SQL tools).

## Core Suites
- [BuiltWhileBroke Home](${SITE_URL}/): Interactive radial hub for all local-first browser suites.
- [All-Type File Converter](${SITE_URL}/converter/): Convert images, PDFs, video, audio, documents, spreadsheets, data, email, archives, subtitles, and 3D meshes locally.
${categories.map(line).join('\n')}

## PDF Toolkit
${pdfTools.map(line).join('\n')}

## Image Toolkit
${imageTools.map(line).join('\n')}

## Media Toolkit
${mediaTools.map(line).join('\n')}

## Finance & Calculators
${financeTools.map(line).join('\n')}

## Text & Writing Tools
${textTools.map(line).join('\n')}

## Design & CSS Studio
${designTools.map(line).join('\n')}

## Data & Sheets Studio
${dataTools.map(line).join('\n')}

## Developer & Everyday Tools
${devTools.map(line).join('\n')}

## Device Testing Suite
${devices.map(line).join('\n')}

## ID & Exam Prep Suite
${idTools.map(line).join('\n')}

## Privacy & Security Suite
${privacyTools.map(line).join('\n')}

## Popular File Conversions
${pairs.map(line).join('\n')}

## Format Reference
${formats.map(line).join('\n')}

## Notes
- Canonical host: ${SITE_URL}
- Full AI documentation: ${SITE_URL}/llms-full.txt
- XML Sitemap: ${SITE_URL}/sitemap.xml
- Execution model: 100% client-side using WebAssembly (ImageMagick, PDF.js), WebCodecs, Web Crypto (AES-256-GCM, SHA-256), and local parsers. No files leave the user's device.
`
}

export function llmsFullTxt(pages = allPages()) {
  const indexable = pages.filter((page) => page.indexable)
  const categories = indexable.filter((page) => page.kind === 'category')
  const devices = indexable.filter((page) => page.kind === 'devices')
  const idTools = indexable.filter((page) => page.kind === 'idTools')
  const privacyTools = indexable.filter((page) => page.kind === 'privacyTools')
  const devTools = indexable.filter((page) => page.kind === 'tools')
  const pdfTools = indexable.filter((page) => page.kind === 'pdfTools')
  const imageTools = indexable.filter((page) => page.kind === 'imageTools')
  const mediaTools = indexable.filter((page) => page.kind === 'mediaTools')
  const financeTools = indexable.filter((page) => page.kind === 'financeTools')
  const textTools = indexable.filter((page) => page.kind === 'textTools')
  const designTools = indexable.filter((page) => page.kind === 'designTools')
  const dataTools = indexable.filter((page) => page.kind === 'dataTools')
  const pairs = indexable.filter((page) => page.kind === 'pair').slice(0, 120)
  const formats = indexable.filter((page) => page.kind === 'format')
  const detailLine = (page) => `- [${page.h1}](${SITE_URL}${page.path}): ${page.description}`

  return `# ${SITE_NAME} — Complete Reference

> ${SITE_NAME} (${SITE_URL}) is a privacy-first, zero-upload browser utility platform running entirely client-side via WebAssembly, WebCodecs, Web Audio, Canvas, and Web Crypto APIs.

## 1. File & Format Converter (${SITE_URL}/converter/)
Supports ${CONVERSION_COUNT.toLocaleString('en-US')}+ format conversions across images, video, audio, PDFs, documents, spreadsheets, structured data, email, subtitles, archives, and 3D meshes.
${categories.map(detailLine).join('\n')}

### Top Conversions
${pairs.map(detailLine).join('\n')}

### Supported Live Formats (${formats.length} pages)
${formats.map(detailLine).join('\n')}

## 2. Device Testing Suite (${SITE_URL}/devices/)
10 browser-native hardware diagnostics without installing drivers:
${devices.map(detailLine).join('\n')}

## 3. ID & Exam Prep Suite (${SITE_URL}/id-tools/)
8 portal-ready photo, signature, and document preparation utilities (35x45 mm, 2x2 in, 300 DPI print sheets, 20KB/50KB/100KB target compression):
${idTools.map(detailLine).join('\n')}

## 4. Privacy & Security Suite (${SITE_URL}/privacy-tools/)
10 local-first redaction, metadata scrubbing, blurring, watermarking, checksum, and AES-256-GCM encryption utilities:
${privacyTools.map(detailLine).join('\n')}

## 5. PDF Toolkit (${SITE_URL}/pdf-tools/)
12 local-first PDF tools for merging, splitting, compressing, watermarking, numbering, unlocking, rotating/reordering, signing, cropping, flattening, and converting PDFs:
${pdfTools.map(detailLine).join('\n')}

## 6. Image Toolkit (${SITE_URL}/image-tools/)
Client-side batch image compression, cropping, transparent PNG keying, color palette extraction, and screenshot mockup framing:
${imageTools.map(detailLine).join('\n')}

## 7. Media Toolkit (${SITE_URL}/media-tools/)
Client-side video trimming, MB compression, audio muting, Video-to-GIF, audio extraction, and audio trimming:
${mediaTools.map(detailLine).join('\n')}

## 8. Finance & Calculators (${SITE_URL}/finance-tools/)
${financeTools.map(detailLine).join('\n')}

## 9. Text & Writing Tools (${SITE_URL}/text-tools/)
${textTools.map(detailLine).join('\n')}

## 10. Design & CSS Studio (${SITE_URL}/design-tools/)
${designTools.map(detailLine).join('\n')}

## 11. Data & Sheets Studio (${SITE_URL}/data-tools/)
${dataTools.map(detailLine).join('\n')}

## 12. Developer & Everyday Tools (${SITE_URL}/tools/)
20 browser-native developer and everyday tools (JSON/YAML, QR, Diff, Regex, Password, Word Counter, Image Resizer, Screen Recorder, Invoice PDF, Hash/JWT, OKLCH Color, Units, Favicon pack, SVG to JSX, UTM Builder):
${devTools.map(detailLine).join('\n')}

## Technical Guarantees
- Zero server uploads: files remain in browser memory.
- Client-side engines: ImageMagick WASM, PDF.js, WebCodecs, Web Crypto API (AES-256-GCM & SHA-256).
- Canonical URLs: ${SITE_URL}/...
`
}

export async function prerender() {
  const template = await readFile(join(DIST, 'index.html'), 'utf8')
  const pages = allPages()
  let written = 0

  for (const page of pages) {
    const target = outputPathFor(page.path)
    const mdTarget = outputMarkdownPathFor(page.path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, renderDocument(page, template, { compact: page.kind === 'pair' && !page.indexable }), 'utf8')
    await writeFile(mdTarget, renderMarkdown(page), 'utf8')
    written++
  }

  const notFoundPage = pageFor('/404/')
  await writeFile(join(DIST, '404.html'), renderDocument(notFoundPage, template), 'utf8')

  await writeFile(join(DIST, 'sitemap.xml'), sitemapXml(pages), 'utf8')
  await writeFile(join(DIST, 'robots.txt'), robotsTxt(), 'utf8')
  await writeFile(join(DIST, 'llms.txt'), llmsTxt(pages), 'utf8')
  await writeFile(join(DIST, 'llms-full.txt'), llmsFullTxt(pages), 'utf8')

  return { pages: written, indexable: pages.filter((page) => page.indexable).length }
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (invokedDirectly) {
  const result = await prerender()
  console.log(`prerender: ${result.pages} pages written, ${result.indexable} indexable, sitemap.xml + robots.txt + llms.txt + llms-full.txt`)
}
