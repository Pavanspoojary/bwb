import { absoluteUrl, SITE_LOCALE, SITE_NAME, SITE_URL, SITE_TAGLINE } from './site.ts'
import { CONVERSION_COUNT } from '../converters/file-formats.ts'
import type { Page } from './pages.ts'

/**
 * Head tags and structured data for one page.
 *
 * `headHtml()` is used by the static prerender and `applyHead()` by the client,
 * so a crawler and a visitor always see the same title, description and JSON-LD.
 */

export interface Head {
  title: string
  description: string
  canonical: string
  robots: string
  type: 'website' | 'article'
  jsonLd: Record<string, unknown>[]
}

const OG_IMAGE = '/og.png'
const OG_WIDTH = '1200'
const OG_HEIGHT = '630'
const OG_ALT = 'BuiltWhileBroke local-first browser tools: File Converter, Device Tests, ID & Exam Prep, and Privacy & Security'

function breadcrumb(page: Page) {
  if (page.crumbs.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: absoluteUrl('/') },
      ...page.crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 2,
        name: crumb.label,
        item: absoluteUrl(crumb.href),
      })),
    ],
  }
}

function faqSchema(page: Page) {
  if (page.faqs.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  }
}

function itemList(page: Page) {
  if (page.links.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page.h1,
    numberOfItems: page.links.length,
    itemListElement: page.links.slice(0, 50).map((link, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: link.label,
      url: absoluteUrl(link.href),
    })),
  }
}

function appCategoryFor(page: Page): { category: string; subCategory: string } {
  if (page.kind === 'devices') return { category: 'UtilitiesApplication', subCategory: 'Hardware diagnostics' }
  if (page.kind === 'idTools') return { category: 'UtilitiesApplication', subCategory: 'Photo and document preparation' }
  if (page.kind === 'vectorizer') return { category: 'MultimediaApplication', subCategory: 'Image vectorization' }
  if (page.kind === 'privacyTools') return { category: 'SecurityApplication', subCategory: 'Privacy, redaction and encryption' }
  if (page.kind === 'tools') return { category: 'DeveloperApplication', subCategory: 'Developer and everyday utilities' }
  if (page.kind === 'pdfTools') return { category: 'UtilitiesApplication', subCategory: 'PDF merge, split, compress, organize and sign' }
  if (page.kind === 'imageTools') return { category: 'MultimediaApplication', subCategory: 'Image compression, cropping and mockup framing' }
  if (page.kind === 'mediaTools') return { category: 'MultimediaApplication', subCategory: 'Video and audio trimming and GIF conversion' }
  if (page.kind === 'financeTools') return { category: 'FinanceApplication', subCategory: 'EMI, SIP, GST and freelance rate calculators' }
  if (page.kind === 'textTools') return { category: 'UtilitiesApplication', subCategory: 'Text cleaner, case converter and find/replace' }
  if (page.kind === 'designTools') return { category: 'DesignApplication', subCategory: 'CSS gradients, glassmorphism, contrast and SVG waves' }
  if (page.kind === 'dataTools') return { category: 'DeveloperApplication', subCategory: 'CSV table viewer, chart maker and SQL formatter' }
  return { category: 'UtilitiesApplication', subCategory: 'File converter' }
}

function howToSchema(page: Page) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use ${page.h1.replace(/^./, (c) => c.toUpperCase())}`,
    description: page.description,
    totalTime: 'PT1M',
    tool: [{ '@type': 'HowToTool', name: 'Web browser (runs locally, zero uploads)' }],
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Add your files or input',
        text: 'Drop one or multiple files into the browser workspace, or enter your input directly.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Configure options',
        text: 'Pick your target format, quality, or tool settings. Everything runs locally on your device.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Download or copy result',
        text: 'Save the converted or processed output straight to your device with zero server uploads.',
      },
    ],
  }
}

function appSchema(page: Page) {
  const { category, subCategory } = appCategoryFor(page)
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page.h1.replace(/^./, (c) => c.toUpperCase()),
    url: absoluteUrl(page.path),
    applicationCategory: category,
    applicationSubCategory: subCategory,
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript, WebAssembly, and modern browser APIs.',
    description: page.description,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  }
  if (page.benefits.length > 0) {
    schema.featureList = page.benefits
  }
  return schema
}

export function headFor(page: Page): Head {
  const canonical = absoluteUrl(page.path)
  const jsonLd: Record<string, unknown>[] = []

  if (page.kind === 'home') {
    const org = {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/icon-512.png'),
        width: 512,
        height: 512,
      },
      description: SITE_TAGLINE,
    }
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      alternateName: 'BWB browser tools',
      url: SITE_URL,
      description: SITE_TAGLINE,
      inLanguage: 'en',
      publisher: org,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/converter/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    })
    jsonLd.push({
      '@context': 'https://schema.org',
      ...org,
    })
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript and WebAssembly. Runs entirely in your browser.',
      description: SITE_TAGLINE,
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: [
        `All-Type File Converter (${CONVERSION_COUNT.toLocaleString('en-US')}+ format pairs)`,
        'PDF Toolkit (10 Merge, Split, Compress, Watermark, Page Numbers, Unlock, Organize & Sign tools)',
        'Image Toolkit (Batch Compress, Crop, Screenshot Mockup, Converter & Vectorizer)',
        'Media Toolkit (Trim Video, Video to GIF, Extract Audio, Trim Audio & Converters)',
        'Device Testing Suite (10 browser hardware diagnostics)',
        'ID & Exam Prep Suite (8 photo, signature, and KB tools)',
        'Privacy & Security Suite (10 metadata, redaction, blur, and AES-256 tools)',
        'Developer & Everyday Tools (18 JSON, QR, Diff, Regex, Hash, Color, Cron, Markdown & UUID tools)',
        'Finance & Calculators (EMI, SIP, GST & Freelance Rate)',
        'Text & Writing Tools (Text Cleaner, Case/Slug, Lorem Ipsum & Find/Replace)',
        'Design & CSS Studio (Gradients, Glassmorphism, Contrast, SVG Waves & Fluid clamp)',
        'Data & Sheets Studio (CSV/JSON Table Viewer, SVG Chart Maker & SQL Formatter)',
      ],
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    })
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'BuiltWhileBroke Tool Suites',
      numberOfItems: 12,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'File Converter', url: absoluteUrl('/converter/') },
        { '@type': 'ListItem', position: 2, name: 'PDF Toolkit', url: absoluteUrl('/pdf-tools/') },
        { '@type': 'ListItem', position: 3, name: 'Image Toolkit', url: absoluteUrl('/image-tools/') },
        { '@type': 'ListItem', position: 4, name: 'Media Toolkit', url: absoluteUrl('/media-tools/') },
        { '@type': 'ListItem', position: 5, name: 'Device Testing Suite', url: absoluteUrl('/devices/') },
        { '@type': 'ListItem', position: 6, name: 'ID & Exam Prep Suite', url: absoluteUrl('/id-tools/') },
        { '@type': 'ListItem', position: 7, name: 'Privacy & Security Suite', url: absoluteUrl('/privacy-tools/') },
        { '@type': 'ListItem', position: 8, name: 'Developer & Everyday Tools', url: absoluteUrl('/tools/') },
        { '@type': 'ListItem', position: 9, name: 'Finance & Calculators', url: absoluteUrl('/finance-tools/') },
        { '@type': 'ListItem', position: 10, name: 'Text & Writing Tools', url: absoluteUrl('/text-tools/') },
        { '@type': 'ListItem', position: 11, name: 'Design & CSS Studio', url: absoluteUrl('/design-tools/') },
        { '@type': 'ListItem', position: 12, name: 'Data & Sheets Studio', url: absoluteUrl('/data-tools/') },
      ],
    })
  }

  if (page.kind === 'index' || page.kind === 'pair' || page.kind === 'format' || page.kind === 'category' || page.kind === 'devices' || page.kind === 'idTools' || page.kind === 'privacyTools' || page.kind === 'tools' || page.kind === 'pdfTools' || page.kind === 'imageTools' || page.kind === 'mediaTools' || page.kind === 'financeTools' || page.kind === 'textTools' || page.kind === 'designTools' || page.kind === 'dataTools' || page.kind === 'vectorizer') jsonLd.push(appSchema(page))
  if (page.kind === 'pair' || page.kind === 'pdfTools' || page.kind === 'imageTools' || page.kind === 'mediaTools' || page.kind === 'idTools' || page.kind === 'privacyTools' || page.kind === 'tools' || page.kind === 'financeTools' || page.kind === 'textTools' || page.kind === 'designTools' || page.kind === 'dataTools' || page.kind === 'vectorizer') jsonLd.push(howToSchema(page))
  if (page.kind === 'index' || page.kind === 'category' || page.kind === 'format') {
    const list = itemList(page)
    if (list) jsonLd.push(list)
  }
  const crumbs = breadcrumb(page)
  if (crumbs) jsonLd.push(crumbs)
  if (page.kind !== 'home') {
    const faq = faqSchema(page)
    if (faq) jsonLd.push(faq)
  }

  return {
    title: page.title,
    description: page.description,
    canonical,
    robots: page.indexable ? 'index,follow,max-image-preview:large,max-snippet:-1' : 'noindex,follow',
    type: 'website',
    jsonLd,
  }
}

function escapeAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** The head tags a static page needs, as an HTML string. */
export function headHtml(head: Head, options: { preloadImage?: boolean; minimal?: boolean } = {}) {
  const tags = [
    `<title>${escapeAttribute(head.title)}</title>`,
    `<meta name="description" content="${escapeAttribute(head.description)}" />`,
    `<link rel="canonical" href="${escapeAttribute(head.canonical)}" />`,
    `<meta name="robots" content="${escapeAttribute(head.robots)}" />`,
  ]
  if (!options.minimal) {
    tags.push(
      `<meta property="og:type" content="${head.type}" />`,
      `<meta property="og:site_name" content="${SITE_NAME}" />`,
      `<meta property="og:locale" content="${SITE_LOCALE}" />`,
      `<meta property="og:title" content="${escapeAttribute(head.title)}" />`,
      `<meta property="og:description" content="${escapeAttribute(head.description)}" />`,
      `<meta property="og:url" content="${escapeAttribute(head.canonical)}" />`,
      `<meta property="og:image" content="${escapeAttribute(absoluteUrl(OG_IMAGE))}" />`,
      `<meta property="og:image:width" content="${OG_WIDTH}" />`,
      `<meta property="og:image:height" content="${OG_HEIGHT}" />`,
      `<meta property="og:image:type" content="image/png" />`,
      `<meta property="og:image:alt" content="${escapeAttribute(OG_ALT)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escapeAttribute(head.title)}" />`,
      `<meta name="twitter:description" content="${escapeAttribute(head.description)}" />`,
      `<meta name="twitter:image" content="${escapeAttribute(absoluteUrl(OG_IMAGE))}" />`,
      `<meta name="twitter:image:alt" content="${escapeAttribute(OG_ALT)}" />`,
    )
    if (options.preloadImage) tags.push(`<link rel="preload" as="image" href="${OG_IMAGE}" />`)
    for (const schema of head.jsonLd) {
      tags.push(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`)
    }
  }
  return tags.join('\n    ')
}

/* --------------------------------------------------------------- client -- */

function setMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
}

function setLink(rel: string, href: string) {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!element) {
    element = document.createElement('link')
    element.rel = rel
    document.head.appendChild(element)
  }
  element.href = href
}

/** Update the document head after a client-side navigation. */
export function applyHead(head: Head) {
  document.title = head.title
  setMeta('meta[name="description"]', { name: 'description', content: head.description })
  setMeta('meta[name="robots"]', { name: 'robots', content: head.robots })
  setMeta('meta[property="og:type"]', { property: 'og:type', content: head.type })
  setMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME })
  setMeta('meta[property="og:locale"]', { property: 'og:locale', content: SITE_LOCALE })
  setMeta('meta[property="og:title"]', { property: 'og:title', content: head.title })
  setMeta('meta[property="og:description"]', { property: 'og:description', content: head.description })
  setMeta('meta[property="og:url"]', { property: 'og:url', content: head.canonical })
  setMeta('meta[property="og:image"]', { property: 'og:image', content: absoluteUrl(OG_IMAGE) })
  setMeta('meta[property="og:image:width"]', { property: 'og:image:width', content: OG_WIDTH })
  setMeta('meta[property="og:image:height"]', { property: 'og:image:height', content: OG_HEIGHT })
  setMeta('meta[property="og:image:type"]', { property: 'og:image:type', content: 'image/png' })
  setMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: OG_ALT })
  setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: head.title })
  setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: head.description })
  setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: absoluteUrl(OG_IMAGE) })
  setMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: OG_ALT })
  setLink('canonical', head.canonical)

  for (const existing of document.head.querySelectorAll('script[type="application/ld+json"]')) {
    existing.remove()
  }
  for (const schema of head.jsonLd) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(schema)
    document.head.appendChild(script)
  }
}
