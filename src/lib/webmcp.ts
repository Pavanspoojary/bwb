import {
  DEVICE_TOOLS_SEO,
  ID_TOOLS_SEO,
  PAIRS,
  PRIVACY_TOOLS_SEO,
  formatSlug,
  pairPath,
} from './seo/pages.ts'
import { CONVERSION_COUNT } from './converters/file-formats.ts'
import { SITE_URL } from './seo/site.ts'

export interface WebMcpToolDefinition {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  execute: (input: Record<string, unknown>, context?: { signal?: AbortSignal }) => Promise<string> | string
}

export interface ModelContextLike {
  registerTool: (tool: WebMcpToolDefinition, options?: { signal?: AbortSignal }) => void | Promise<void>
}

const SUITES = [
  {
    id: 'converter',
    name: 'All-Type File Converter',
    path: '/converter/',
    summary: `${CONVERSION_COUNT.toLocaleString('en-US')}+ local conversions across images, video, audio, PDFs, documents, spreadsheets, data, and archives.`,
  },
  {
    id: 'devices',
    name: 'Device Testing Suite',
    path: '/devices/',
    summary: `${DEVICE_TOOLS_SEO.length} browser hardware diagnostics for keyboard NKRO, mouse 8kHz polling, mic, webcam, dead pixels, and gamepad drift.`,
  },
  {
    id: 'id-tools',
    name: 'ID & Exam Prep Suite',
    path: '/id-tools/',
    summary: `${ID_TOOLS_SEO.length} local-first utilities for passport photos, signature resizing, 20KB/50KB/100KB compression, print sheets, and upload validation.`,
  },
  {
    id: 'privacy-tools',
    name: 'Privacy & Security Suite',
    path: '/privacy-tools/',
    summary: `${PRIVACY_TOOLS_SEO.length} local utilities for EXIF/PDF metadata removal, redaction, face blur, watermarking, SHA-256 checksums, and AES-256-GCM encryption.`,
  },
]

function buildCatalog() {
  return [
    ...DEVICE_TOOLS_SEO.map((t) => ({ name: t.name, suite: 'devices', path: `/devices/${t.id}/`, description: t.description })),
    ...ID_TOOLS_SEO.map((t) => ({ name: t.name, suite: 'id-tools', path: `/id-tools/${t.id}/`, description: t.description })),
    ...PRIVACY_TOOLS_SEO.map((t) => ({ name: t.name, suite: 'privacy-tools', path: `/privacy-tools/${t.id}/`, description: t.description })),
  ]
}

export function createWebMcpTools(onNavigate?: (path: string) => void): WebMcpToolDefinition[] {
  return [
    {
      name: 'list_suites',
      description: 'List all 4 local-first browser tool suites on BuiltWhileBroke with their URLs and capabilities.',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: () => JSON.stringify({ site: SITE_URL, zeroUploads: true, suites: SUITES }),
    },
    {
      name: 'search_tools',
      description: 'Search BuiltWhileBroke utilities and file conversion pairs by keyword locally in the browser.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keyword such as "passport", "png to jpg", "exif", or "keyboard"' },
          limit: { type: 'integer', description: 'Maximum number of matches to return', default: 10 },
        },
        required: ['query'],
      },
      execute: ({ query, limit }) => {
        const q = String(query ?? '').trim().toLowerCase()
        const max = Math.min(Math.max(Number(limit) || 10, 1), 25)
        if (!q) return JSON.stringify({ query: q, tools: [], conversions: [] })

        const tools = buildCatalog()
          .filter((t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.suite.includes(q))
          .slice(0, max)

        const normalizedQuery = q.replace(/\s+to\s+/g, '-to-')
        const conversions = PAIRS.filter(
          (p) => p.slug.includes(normalizedQuery) || p.source.includes(q) || p.target.includes(q),
        )
          .slice(0, max)
          .map((p) => ({ slug: p.slug, category: p.category, path: pairPath(p.source, p.target) }))

        return JSON.stringify({ query: q, tools, conversions })
      },
    },
    {
      name: 'check_conversion_support',
      description: 'Check if converting from a source file extension to a target extension is supported locally in BuiltWhileBroke.',
      inputSchema: {
        type: 'object',
        properties: {
          source: { type: 'string', description: 'Source file extension (e.g. "png", "pdf", "heic")' },
          target: { type: 'string', description: 'Target file extension (e.g. "jpg", "webp", "txt")' },
        },
        required: ['source', 'target'],
      },
      execute: ({ source, target }) => {
        const src = formatSlug(String(source ?? '').trim().toLowerCase().replace(/^\./, ''))
        const tgt = formatSlug(String(target ?? '').trim().toLowerCase().replace(/^\./, ''))
        const match = PAIRS.find((p) => formatSlug(p.source) === src && formatSlug(p.target) === tgt)
        if (!match) {
          return JSON.stringify({ supported: false, source: src, target: tgt })
        }
        const path = pairPath(match.source, match.target)
        return JSON.stringify({
          supported: true,
          source: match.source,
          target: match.target,
          category: match.category,
          path,
          url: `${SITE_URL}${path}`,
          clientSideOnly: true,
        })
      },
    },
    {
      name: 'navigate_to_tool',
      description: 'Navigate the current BuiltWhileBroke browser tab client-side to a suite, tool, or converter path.',
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Internal route path starting with "/" (e.g. "/converter/", "/devices/keyboard/", "/id-tools/passport-photo/")' },
        },
        required: ['path'],
      },
      execute: ({ path }) => {
        const targetPath = String(path ?? '/').trim()
        if (!targetPath.startsWith('/')) {
          return JSON.stringify({ navigated: false, error: 'Path must start with "/"' })
        }
        if (typeof window !== 'undefined') {
          if (onNavigate) onNavigate(targetPath)
          else window.location.assign(targetPath)
        }
        return JSON.stringify({ navigated: true, path: targetPath })
      },
    },
  ]
}

/**
 * Registers BuiltWhileBroke tools via the client-side WebMCP API when available.
 * Zero server compute is used; all tools execute locally in the visitor's browser.
 */
export function registerWebMcpTools(
  options?: { modelContext?: ModelContextLike | null; onNavigate?: (path: string) => void } | ModelContextLike | null,
): () => void {
  const opts = options && 'registerTool' in options ? { modelContext: options } : (options ?? {})
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { modelContext?: ModelContextLike }) : undefined
  const doc = typeof document !== 'undefined' ? (document as Document & { modelContext?: ModelContextLike }) : undefined
  const modelContext = opts.modelContext ?? nav?.modelContext ?? doc?.modelContext
  if (!modelContext || typeof modelContext.registerTool !== 'function') {
    return () => {}
  }

  const controller = new AbortController()
  for (const tool of createWebMcpTools(opts.onNavigate)) {
    try {
      void modelContext.registerTool(tool, { signal: controller.signal })
    } catch {
      // Ignore browsers with partial/experimental modelContext errors.
    }
  }
  return () => controller.abort()
}
