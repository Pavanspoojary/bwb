/**
 * Site-wide SEO constants.
 *
 * `SITE_URL` is the origin used for canonical URLs, Open Graph tags and the
 * sitemap. Set `SITE_URL` (build) or `VITE_SITE_URL` (client) when deploying to
 * a different domain — every page derives its canonical from it.
 */

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL
const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SITE_URL

export const SITE_URL = (nodeEnv || env || 'https://www.builtwhilebroke.tech').replace(/\/+$/, '')

export const SITE_NAME = 'BuiltWhileBroke'
export const SITE_TAGLINE = 'Convert files, test your devices, prepare ID and exam photos, and protect sensitive documents with free browser tools.'
export const SITE_LOCALE = 'en_US'

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
