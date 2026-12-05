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
    body { margin: 0; background: #101010; color: #f5f5f2; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
    .s-shell { max-width: 52rem; margin: 0 auto; padding: 0 1.25rem 3rem; }
    .s-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 4rem; border-bottom: 1px solid #262624; }
    .s-brand { display: inline-flex; align-items: center; gap: .5rem; color: #f5f5f2; font-weight: 600; font-size: .875rem; text-decoration: none; }
    .s-nav { display: flex; gap: 1rem; font-size: .8125rem; }
    .s-nav a { color: #a3a39c; text-decoration: none; }
    .s-nav a:hover { color: #fff; }
    .s-shell main { padding-top: 2.5rem; }
    .s-shell h1 { font-size: clamp(2rem, 5.5vw, 3.25rem); line-height: 1.05; letter-spacing: -.045em; margin: 0 0 1rem; }
    .s-shell h2 { font-size: 1.25rem; letter-spacing: -.01em; margin: 2.25rem 0 .75rem; }
    .s-shell p, .s-shell li, .s-shell dd, .s-shell dt { font-size: .9375rem; line-height: 1.65; color: #b9b9b1; }
    .s-crumbs { font-size: .75rem; color: #82827a; margin-bottom: 1.5rem; }
    .s-crumbs a { color: #82827a; text-decoration: none; }
    .s-lead { max-width: 42rem; }
    .s-slot { margin: 1.75rem 0; border: 1px dashed #3a3a36; border-radius: 1rem; padding: 1.25rem; color: #a3a39c; font-size: .875rem; background: #141413; }
    .s-shell ol, .s-shell ul { padding-left: 1.15rem; }
    .s-shell li { margin: .35rem 0; }
    .s-shell dl { display: grid; gap: .25rem; }
    .s-fact { display: flex; justify-content: space-between; gap: 1rem; border-bottom: 1px solid #262624; padding: .4rem 0; }
    .s-fact dd { margin: 0; color: #e8e8e3; font-weight: 500; text-align: right; }
    .s-shell details { border-bottom: 1px solid #262624; padding: .6rem 0; }
    .s-shell summary { cursor: pointer; color: #e8e8e3; font-size: .875rem; font-weight: 500; }
    .s-links { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: .25rem 1rem; }
    .s-links a { color: #d4d4cd; text-decoration: none; font-size: .875rem; }
    .s-links a:hover { color: #ffffff; }
    .s-foot { border-top: 1px solid #262624; margin-top: 3rem; padding-top: 1rem; font-size: .75rem; color: #82827a; display: flex; flex-wrap: wrap; gap: .75rem 1rem; }
    .s-foot a { color: #82827a; }
`

function staticHeader() {
  return `<header class="s-head">
      <a class="s-brand" href="/"><img src="/bwb-mark.svg" width="23" height="23" alt="" /> ${SITE_NAME}</a>
      <nav class="s-nav" aria-label="Site">
        <a href="/converter/">Converters</a>
        <a href="/converter/images/">Images</a>
        <a href="/about/">About</a>
      </nav>
    </header>`
}

function staticFooter() {
  return `<footer class="s-foot">
      <a href="/">Home</a>
      <a href="/converter/">All converters</a>
      <a href="/format/png/">PNG</a>
      <a href="/format/jpg/">JPG</a>
      <a href="/format/pdf/">PDF</a>
      <a href="/format/mp4/">MP4</a>
      <a href="/about/">About</a>
      <a href="/privacy/">Privacy</a>
      <span>Files stay on your device.</span>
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
  const sections = [
    `<h1>${escapeHtml(page.h1)}</h1>`,
    page.intro.map((paragraph) => `<p class="s-lead">${escapeHtml(paragraph)}</p>`).join(''),
    `<div class="s-slot">The converter loads here and runs entirely in your browser. <noscript>Enable JavaScript to convert files — nothing is uploaded either way.</noscript></div>`,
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
    <link rel="icon" type="image/svg+xml" href="/bwb-mark.svg" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta name="theme-color" content="#101010" />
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

export function outputPathFor(path) {
  return path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html')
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
  return `# ${SITE_NAME} — free, local-first file converter
User-agent: *
Allow: /

# Long-tail converter pages are noindex,follow but remain crawlable.
Sitemap: ${SITE_URL}/sitemap.xml
`
}

export function llmsTxt(pages = allPages()) {
  const indexable = pages.filter((page) => page.indexable)
  const categories = indexable.filter((page) => page.kind === 'category')
  const formats = indexable.filter((page) => page.kind === 'format').slice(0, 40)
  const pairs = indexable.filter((page) => page.kind === 'pair' && page.priority >= 0.8).slice(0, 60)
  const line = (page) => `- [${page.h1}](${SITE_URL}${page.path}): ${page.description.slice(0, 140)}`
  return `# ${SITE_NAME}

> ${SITE_NAME} is a free file converter that runs entirely in the browser with zero uploads — 100% private by design. It supports PDFs, images, video, audio, documents, spreadsheets, data, email, archives, subtitles and 3D meshes across 6,224 source-to-output pairs.

## Converters
${categories.map(line).join('\n')}

## Popular conversions
${pairs.map(line).join('\n')}

## Format reference
${formats.map(line).join('\n')}

## Notes
- Canonical host: ${SITE_URL}
- Every listed conversion is executed client-side with WebAssembly, WebCodecs or local parsers.
- Formats that have no in-browser engine are catalogued but not offered as conversions.
`
}

export async function prerender() {
  const template = await readFile(join(DIST, 'index.html'), 'utf8')
  const pages = allPages()
  let written = 0

  for (const page of pages) {
    const target = outputPathFor(page.path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, renderDocument(page, template, { compact: page.kind === 'pair' && !page.indexable }), 'utf8')
    written++
  }

  const notFoundPage = pageFor('/404/')
  await writeFile(join(DIST, '404.html'), renderDocument(notFoundPage, template), 'utf8')

  await writeFile(join(DIST, 'sitemap.xml'), sitemapXml(pages), 'utf8')
  await writeFile(join(DIST, 'robots.txt'), robotsTxt(), 'utf8')
  await writeFile(join(DIST, 'llms.txt'), llmsTxt(pages), 'utf8')

  return { pages: written, indexable: pages.filter((page) => page.indexable).length }
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (invokedDirectly) {
  const result = await prerender()
  console.log(`prerender: ${result.pages} pages written, ${result.indexable} indexable, sitemap.xml + robots.txt + llms.txt`)
}
