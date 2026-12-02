import { absoluteUrl, SITE_LOCALE, SITE_NAME, SITE_URL, SITE_TAGLINE } from './site.ts'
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

const OG_IMAGE = '/og.svg'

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

function appSchema(page: Page) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: page.h1.replace(/^./, (c) => c.toUpperCase()),
    url: absoluteUrl(page.path),
    applicationCategory: 'UtilitiesApplication',
    applicationSubCategory: 'File converter',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript. Runs in Chrome, Edge, Firefox and Safari.',
    description: page.description,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  }
}

export function headFor(page: Page): Head {
  const canonical = absoluteUrl(page.path)
  const jsonLd: Record<string, unknown>[] = []

  if (page.kind === 'home') {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      alternateName: 'BWB file converter',
      url: SITE_URL,
      description: SITE_TAGLINE,
      inLanguage: 'en',
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: absoluteUrl('/bwb-mark.svg') },
    })
  }

  if (page.kind === 'pair' || page.kind === 'format' || page.kind === 'category' || page.kind === 'devices' || page.kind === 'idTools' || page.kind === 'privacyTools') jsonLd.push(appSchema(page))
  if (page.kind === 'index' || page.kind === 'category' || page.kind === 'format') {
    const list = itemList(page)
    if (list) jsonLd.push(list)
  }
  const crumbs = breadcrumb(page)
  if (crumbs) jsonLd.push(crumbs)
  const faq = faqSchema(page)
  if (faq) jsonLd.push(faq)

  return {
    title: page.title,
    description: page.description,
    canonical,
    robots: page.indexable ? 'index,follow,max-image-preview:large,max-snippet:-1' : 'noindex,follow',
    type: page.kind === 'pair' ? 'article' : 'website',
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
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escapeAttribute(head.title)}" />`,
      `<meta name="twitter:description" content="${escapeAttribute(head.description)}" />`,
      `<meta name="twitter:image" content="${escapeAttribute(absoluteUrl(OG_IMAGE))}" />`,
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

let schemaScripts: HTMLScriptElement[] = []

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
  setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: head.title })
  setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: head.description })
  setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: absoluteUrl(OG_IMAGE) })
  setLink('canonical', head.canonical)

  for (const script of schemaScripts) script.remove()
  schemaScripts = head.jsonLd.map((schema) => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(schema)
    document.head.appendChild(script)
    return script
  })
}
