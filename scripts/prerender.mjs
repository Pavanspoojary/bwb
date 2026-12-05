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
import { allPages, pageFor } from '../src/lib/seo/pages.ts'
import { headFor, headHtml } from '../src/lib/seo/meta.ts'
import { formatLabel } from '../src/lib/converters/file-formats.ts'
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
    body { margin: 0; background: var(--color-converter-ground, #1c1c1b); color: var(--color-neutral-100, #f4f3ef); font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .s-shell { max-width: 52rem; margin: 0 auto; padding: 0 1.25rem 3rem; }
    .s-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 4rem; border-bottom: 1px solid #2c2c2a; }
    .s-brand { display: inline-flex; align-items: center; gap: .5rem; color: #f4f3ef; font-weight: 500; font-size: .875rem; text-decoration: none; }
    .s-nav { display: flex; flex-wrap: wrap; gap: 1rem; font-size: .8125rem; }
    .s-nav a { color: #a3a39c; text-decoration: none; }
    .s-nav a:hover { color: #ffffff; }
    .s-shell main { padding-top: 2.5rem; }
    .s-shell h1 { font-size: clamp(2rem, 5.5vw, 3.25rem); line-height: 1.05; letter-spacing: -.035em; font-weight: 500; margin: 0 0 1rem; }
    .s-shell h2 { font-size: 1.125rem; letter-spacing: -.015em; font-weight: 500; margin: 2.25rem 0 .75rem; }
    .s-shell p, .s-shell li, .s-shell dd, .s-shell dt { font-size: .9375rem; line-height: 1.65; color: #b9b9b1; }
    .s-crumbs { font-size: .75rem; color: #82827a; margin-bottom: 1.5rem; }
    .s-crumbs a { color: #82827a; text-decoration: none; }
    .s-lead { max-width: 42rem; }
    .s-slot { margin: 1.75rem 0; border: 1px dashed #3a3a36; border-radius: 1rem; padding: 1.25rem; color: #a3a39c; font-size: .875rem; background: #252523; }
    .s-shell ol, .s-shell ul { padding-left: 1.15rem; }
    .s-shell li { margin: .35rem 0; }
    .s-shell dl { display: grid; gap: .25rem; }
    .s-fact { display: flex; justify-content: space-between; gap: 1rem; border-bottom: 1px solid #2c2c2a; padding: .4rem 0; }
    .s-fact dd { margin: 0; color: #f4f3ef; font-weight: 500; text-align: right; }
    .s-shell details { border-bottom: 1px solid #2c2c2a; padding: .6rem 0; }
    .s-shell summary { cursor: pointer; color: #f4f3ef; font-size: .875rem; font-weight: 500; }
    .s-links { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: .25rem 1rem; }
    .s-links a { color: #d4d4cd; text-decoration: none; font-size: .875rem; }
    .s-links a:hover { color: #ffffff; }
    .s-foot { border-top: 1px solid #2c2c2a; margin-top: 3rem; padding-top: 1rem; font-size: .75rem; color: #82827a; display: flex; flex-wrap: wrap; gap: .75rem 1rem; }
    .s-foot a { color: #82827a; }
`

function staticHeader() {
  return `<header class="s-head">
      <a class="s-brand" href="/"><img src="/bwb-mark.svg" width="20" height="20" alt="" /> builtwhilebroke</a>
      <nav class="s-nav" aria-label="Site">
        <a href="/converter/">Converter</a>
        <a href="/devices/">Devices</a>
        <a href="/id-tools/">ID Prep</a>
        <a href="/privacy-tools/">Privacy</a>
        <a href="/about/">About</a>
      </nav>
    </header>`
}

function staticFooter() {
  return `<footer class="s-foot">
      <a href="/">Home</a>
      <a href="/converter/">File Converter</a>
      <a href="/devices/">Device Tests</a>
      <a href="/id-tools/">ID &amp; Exam Prep</a>
      <a href="/privacy-tools/">Privacy &amp; Security</a>
      <a href="/about/">About</a>
      <a href="/privacy/">Privacy Policy</a>
      <a href="/llms.txt">llms.txt</a>
      <span>Zero uploads. Runs locally on your device.</span>
    </footer>`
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
  return `<section><h2>${page.kind === 'pair' ? 'Related conversions' : 'Browse converters'}</h2><ul class="s-links">${page.links
    .slice(0, limit)
    .map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`)
    .join('')}</ul></section>`
}

/** Readable markup inserted into #root before React mounts. */
export function renderBody(page, { compact = false } = {}) {
  const heading = page.pair
    ? `convert ${formatLabel(page.pair.source)} to ${formatLabel(page.pair.target)}`
    : page.format
      ? `convert ${formatLabel(page.format)}`
      : 'convert a file'
  const slotText =
    page.kind === 'home'
      ? 'Four local-first browser suites: All-Type File Converter (6,224+ conversions), Device Testing Suite (10 hardware diagnostics), ID & Exam Prep (8 photo and KB tools), and Privacy & Security (10 metadata, redaction, blur, and AES-256 tools).'
      : page.kind === 'devices'
        ? 'The hardware diagnostic tool loads here and runs locally in your browser. Zero uploads or drivers required.'
        : page.kind === 'idTools'
          ? 'The ID and exam preparation tool loads here and processes photos, signatures, and PDFs locally on your device.'
          : page.kind === 'privacyTools'
            ? 'The privacy and security tool loads here and runs encryption, redaction, and metadata stripping locally in your browser.'
            : 'The converter loads here and runs entirely in your browser. Nothing is uploaded.'
  const sections = [
    `<h1>${escapeHtml(page.h1)}</h1>`,
    page.intro.map((paragraph) => `<p class="s-lead">${escapeHtml(paragraph)}</p>`).join(''),
    `<div class="s-slot">${escapeHtml(slotText)} <noscript>Enable JavaScript to use interactive browser tools.</noscript></div>`,
  ]

  if (!compact) {
    if (page.steps.length) sections.push(`<section><h2>How to ${escapeHtml(heading)}</h2>${listHtml(page.steps, true)}</section>`)
    if (page.benefits.length) sections.push(`<section><h2>Why use this converter</h2>${listHtml(page.benefits)}</section>`)
    if (page.facts.length) sections.push(`<section><h2>At a glance</h2>${factsHtml(page.facts)}</section>`)
    sections.push(faqHtml(page.faqs))
  }

  sections.push(linksHtml(page, compact ? 20 : 60))

  return `<div class="s-shell">${staticHeader()}<main>${crumbHtml(page)}${sections.join('')}</main>${staticFooter()}</div>`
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
  return `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" type="image/svg+xml" href="/bwb-mark.svg" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="mask-icon" href="/bwb-mark.svg" color="#1c1c1b" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta name="theme-color" content="#1c1c1b" />
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-PSPWNN53');</script>
    <!-- End Google Tag Manager -->
    <script type="text/javascript">
      (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "zn75adf990");
    </script>
    ${headHtml(head, { minimal: compact })}
    <style>${CRITICAL_CSS}</style>
    ${assetTags(template)}
  </head>
  <body>
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PSPWNN53" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->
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
  const pairs = indexable.filter((page) => page.kind === 'pair' && page.priority >= 0.8).slice(0, 30)
  const formats = indexable.filter((page) => page.kind === 'format').slice(0, 20)
  const line = (page) => `- [${page.h1}](${SITE_URL}${page.path}): ${page.description.slice(0, 140)}`
  return `# ${SITE_NAME}

> ${SITE_NAME} is a free, local-first browser toolkit with zero uploads — every tool runs client-side in your browser. It includes four core suites: All-Type File Converter (6,224+ source-to-output conversions), Device Testing Suite (10 hardware diagnostics), ID & Exam Prep Suite (8 passport, signature, and KB compression tools), and Privacy & Security Suite (10 metadata, redaction, face blur, watermark, and AES-256 encryption tools).

## Core Suites
- [BuiltWhileBroke Home](${SITE_URL}/): Interactive radial hub for all 4 local-first browser suites.
- [All-Type File Converter](${SITE_URL}/converter/): Convert images, PDFs, video, audio, documents, spreadsheets, data, email, archives, subtitles, and 3D meshes locally.
${categories.map(line).join('\n')}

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
  const pairs = indexable.filter((page) => page.kind === 'pair').slice(0, 120)
  const formats = indexable.filter((page) => page.kind === 'format')
  const detailLine = (page) => `- [${page.h1}](${SITE_URL}${page.path}): ${page.description}`

  return `# ${SITE_NAME} — Complete Reference

> ${SITE_NAME} (${SITE_URL}) is a privacy-first, zero-upload browser utility platform running entirely client-side via WebAssembly, WebCodecs, Web Audio, Canvas, and Web Crypto APIs.

## 1. File & Format Converter (${SITE_URL}/converter/)
Supports 6,224+ format conversions across images, video, audio, PDFs, documents, spreadsheets, structured data, email, subtitles, archives, and 3D meshes.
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
