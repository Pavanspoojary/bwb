/**
 * The SEO page graph.
 *
 * Every live conversion pair, every live format and every engine family gets a
 * page. The same model powers the React routes, the static prerender and the
 * sitemap, so a URL can never drift out of sync with the engine lists.
 *
 * Index control: high-demand pairs and pairs between common formats are
 * indexable; the long tail is `noindex, follow` so it still serves visitors and
 * passes link equity without bloating the index with near-duplicate pages.
 */
import { catalogEntry } from '../converters/catalog.ts'
import {
  CONVERSION_COUNT,
  FILE_CATEGORIES,
  FILE_GROUPS,
  formatLabel,
  normalizeExtension,
  formatsFor,
  type FileCategory,
} from '../converters/file-formats.ts'
import { CATEGORY_COPY, FORMAT_NOTES, SHORT_SUMMARY, pairQuality } from './copy.ts'
import { absoluteUrl, SITE_NAME, SITE_TAGLINE } from './site.ts'

export interface PageLink {
  label: string
  href: string
}

export interface Faq {
  q: string
  a: string
}

export interface Fact {
  label: string
  value: string
}

export type RouteKind = 'home' | 'index' | 'vectorizer' | 'devices' | 'idTools' | 'privacyTools' | 'tools' | 'pdfTools' | 'imageTools' | 'mediaTools' | 'financeTools' | 'textTools' | 'designTools' | 'dataTools' | 'category' | 'format' | 'pair' | 'about' | 'privacy' | 'advertise' | 'notFound'

export interface Page {
  kind: RouteKind
  path: string
  title: string
  description: string
  h1: string
  intro: string[]
  indexable: boolean
  priority: number
  updated: string
  crumbs: PageLink[]
  links: PageLink[]
  faqs: Faq[]
  facts: Fact[]
  steps: string[]
  benefits: string[]
  pair?: Pair
  category?: FileCategory
  format?: string
  deviceTool?: string
  idTool?: string
  privacyTool?: string
  devTool?: string
  pdfTool?: string
  imageTool?: string
  mediaTool?: string
  financeTool?: string
  textTool?: string
  designTool?: string
  dataTool?: string
  preset?: ToolPreset
}

export interface ToolPreset {
  targetMb?: number
  targetKb?: number
  presetId?: string
}

export interface Pair {
  source: string
  target: string
  category: FileCategory
  slug: string
}

/** Friendly URL segment; `jpeg` becomes `jpg` because that is what people type. */
export function formatSlug(ext: string) {
  return ext === 'jpeg' ? 'jpg' : ext
}

export function pairSlug(source: string, target: string) {
  return `${formatSlug(source)}-to-${formatSlug(target)}`
}

export function pairPath(source: string, target: string) {
  return `/convert/${pairSlug(source, target)}/`
}

export function formatPath(ext: string) {
  return `/format/${formatSlug(ext)}/`
}

export const CATEGORY_SLUGS: Record<FileCategory, string> = {
  image: 'images',
  video: 'video',
  audio: 'audio',
  document: 'documents',
  spreadsheet: 'spreadsheets',
  data: 'data',
  email: 'email',
  archive: 'archives',
  subtitle: 'subtitles',
  mesh: '3d',
}

const SLUG_CATEGORIES = new Map(Object.entries(CATEGORY_SLUGS).map(([category, slug]) => [slug, category as FileCategory]))

export function categoryPath(category: FileCategory) {
  return `/converter/${CATEGORY_SLUGS[category]}/`
}

export const UPDATED = '2026-12-02'

/* ------------------------------------------------------------------ pairs -- */

export const PAIRS: Pair[] = []
const PAIR_BY_SLUG = new Map<string, Pair>()

for (const category of FILE_CATEGORIES) {
  for (const source of FILE_GROUPS[category].inputs as readonly string[]) {
    for (const target of formatsFor(category, source)) {
      const slug = pairSlug(source, target)
      if (PAIR_BY_SLUG.has(slug)) continue
      const pair: Pair = { source, target, category, slug }
      PAIR_BY_SLUG.set(slug, pair)
      PAIRS.push(pair)
    }
  }
}

export const PAIRS_BY_CATEGORY = FILE_CATEGORIES.reduce((map, category) => {
  map[category] = PAIRS.filter((pair) => pair.category === category)
  return map
}, {} as Record<FileCategory, Pair[]>)

export function pairFromSlug(slug: string) {
  const direct = PAIR_BY_SLUG.get(slug)
  if (direct) return direct
  const [source, target, extra] = slug.split('-to-')
  if (!source || !target || extra !== undefined) return undefined
  return PAIR_BY_SLUG.get(pairSlug(normalizeExtension(source), normalizeExtension(target)))
}

export const LIVE_FORMATS = Array.from(new Set(PAIRS.flatMap((pair) => [pair.source, pair.target]))).sort()

const FORMAT_BY_SLUG = new Map(LIVE_FORMATS.map((ext) => [formatSlug(ext), ext]))

export function formatFromSlug(slug: string) {
  return FORMAT_BY_SLUG.get(slug) ?? FORMAT_BY_SLUG.get(formatSlug(normalizeExtension(slug)))
}

export function targetsOf(source: string) {
  return PAIRS.filter((pair) => pair.source === source)
}

export function sourcesOf(target: string) {
  return PAIRS.filter((pair) => pair.target === target)
}

/* ------------------------------------------------------------ index tiers -- */

const COMMON: Record<FileCategory, { sources: string[]; targets: string[] }> = {
  image: {
    sources: ['png', 'jpeg', 'webp', 'heic', 'heif', 'svg', 'gif', 'bmp', 'tiff', 'avif', 'ico', 'jxl', 'jp2', 'psd', 'cr2', 'nef', 'arw', 'dng', 'tga', 'exr', 'hdr', 'dds', 'xcf'],
    targets: ['png', 'jpeg', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'ico', 'pdf', 'svg', 'jxl', 'jp2', 'tga', 'exr', 'hdr', 'dds', 'pbm', 'xbm', 'xpm', 'wbmp', 'ppm', 'pgm'],
  },
  video: {
    sources: ['avi', 'wmv', 'flv', 'mp4', 'mov', 'mkv', 'webm', 'm4v', 'mpeg', 'ts', 'mts', 'm2ts'],
    targets: ['mp4', 'webm', 'mov', 'mkv', 'm4v', 'mpg', 'mp3', 'wav', 'm4a', 'm4r', 'ogg', 'flac', 'aac'],
  },
  audio: {
    sources: ['mp3', 'wav', 'm4a', 'm4b', 'aac', 'flac', 'ogg', 'oga', 'opus', 'mka'],
    targets: ['mp3', 'wav', 'm4a', 'm4r', 'aac', 'ogg', 'flac'],
  },
  document: {
    sources: ['pdf', 'docx', 'doc', 'odt', 'rtf', 'txt', 'md', 'html', 'epub', 'fb2', 'pptx', 'odp', 'pages', 'hwp'],
    targets: ['pdf', 'txt', 'md', 'html', 'json', 'png', 'jpeg', 'webp', 'docx', 'odt', 'epub', 'rtf'],
  },
  spreadsheet: {
    sources: ['xls', 'numbers', 'xlsx', 'xlsm', 'ods', 'ots', 'fods'],
    targets: ['csv', 'tsv', 'json', 'md', 'html', 'xml', 'xlsx', 'ods'],
  },
  data: {
    sources: ['json', 'json5', 'jsonc', 'yaml', 'yml', 'csv', 'tsv', 'xml', 'toml', 'ini', 'env', 'properties', 'props', 'ndjson', 'jsonl', 'sql'],
    targets: ['json', 'json5', 'jsonc', 'yaml', 'csv', 'tsv', 'xml', 'toml', 'ini', 'env', 'properties', 'ndjson', 'sql', 'md', 'html', 'pdf', 'xlsx', 'ods'],
  },
  email: {
    sources: ['eml', 'emlx', 'mbox', 'mbx', 'vcf', 'vcard', 'ics', 'ical', 'ifb', 'vcs'],
    targets: ['txt', 'json', 'html', 'md', 'pdf'],
  },
  archive: {
    sources: ['rar', '7z', 'zip', 'jar', 'apk', 'ipa', 'whl', 'nupkg', 'vsix', 'cbz', 'gz', 'gzip', 'tgz', 'tar'],
    targets: ['zip', 'tar', 'tgz', 'gz', 'txt'],
  },
  subtitle: {
    sources: ['srt', 'vtt', 'ass', 'ssa', 'sbv', 'sub', 'lrc', 'ttml', 'dfxp', 'smi', 'sami'],
    targets: ['srt', 'vtt', 'ass', 'txt'],
  },
  mesh: {
    sources: ['obj', 'stl', 'ply', 'gltf', 'glb'],
    targets: ['obj', 'stl', 'ply', 'gltf', 'glb'],
  },
}

const COMMON_SETS = Object.fromEntries(
  FILE_CATEGORIES.map((category) => [
    category,
    { sources: new Set(COMMON[category].sources), targets: new Set(COMMON[category].targets) },
  ])
) as Record<FileCategory, { sources: Set<string>; targets: Set<string> }>

/** The searches this tool is most likely to be found by. */
export const POPULAR: [string, string][] = [
  ['png', 'jpeg'], ['jpeg', 'png'], ['heic', 'jpeg'], ['heic', 'png'], ['heic', 'webp'], ['webp', 'png'], ['webp', 'jpeg'],
  ['svg', 'png'], ['avif', 'jpeg'], ['avif', 'png'], ['avif', 'webp'], ['tiff', 'jpeg'], ['bmp', 'png'], ['gif', 'png'],
  ['psd', 'png'], ['cr2', 'jpeg'], ['nef', 'jpeg'], ['dng', 'jpeg'], ['arw', 'jpeg'],
  ['png', 'pdf'], ['jpeg', 'pdf'], ['pdf', 'png'], ['pdf', 'jpeg'], ['pdf', 'txt'], ['pdf', 'docx'],
  ['svg', 'jpeg'], ['png', 'svg'], ['jpeg', 'svg'], ['webp', 'svg'], ['png', 'ico'], ['png', 'webp'], ['jpeg', 'webp'], ['ico', 'png'],
  ['mov', 'mp4'], ['mkv', 'mp4'], ['webm', 'mp4'], ['mp4', 'mp3'], ['mp4', 'wav'], ['mp4', 'gif'], ['mov', 'gif'], ['mp4', 'm4r'], ['mp4', 'mpg'],
  ['ts', 'mp4'], ['m4v', 'mp4'], ['mp4', 'mov'], ['mov', 'webm'], ['webm', 'mp3'],
  ['wav', 'mp3'], ['m4a', 'mp3'], ['m4a', 'wav'], ['flac', 'mp3'], ['ogg', 'mp3'], ['opus', 'mp3'], ['mp3', 'wav'], ['mp3', 'm4r'], ['wav', 'm4r'],
  ['docx', 'txt'], ['docx', 'md'], ['docx', 'html'], ['docx', 'pdf'], ['epub', 'md'], ['epub', 'txt'], ['epub', 'pdf'],
  ['md', 'html'], ['html', 'md'], ['html', 'txt'], ['html', 'pdf'], ['txt', 'pdf'], ['md', 'pdf'], ['odt', 'pdf'],
  ['xlsx', 'csv'], ['xlsx', 'json'], ['xlsx', 'pdf'], ['csv', 'json'], ['csv', 'xlsx'], ['json', 'xlsx'], ['ods', 'csv'], ['tsv', 'csv'],
  ['json', 'csv'], ['json', 'yaml'], ['yaml', 'json'], ['yaml', 'toml'], ['toml', 'json'], ['env', 'json'], ['json', 'xml'], ['xml', 'json'], ['json', 'md'], ['csv', 'pdf'], ['json', 'pdf'],
  ['eml', 'pdf'], ['eml', 'json'], ['mbox', 'json'], ['vcf', 'json'], ['ics', 'json'],
  ['zip', 'tar'], ['tar', 'zip'], ['gz', 'zip'], ['7z', 'zip'], ['zip', 'txt'],
  ['srt', 'vtt'], ['vtt', 'srt'], ['ass', 'srt'],
  ['obj', 'stl'], ['stl', 'obj'], ['glb', 'obj'], ['gltf', 'glb'], ['ply', 'stl'],
]

const POPULAR_SLUGS = new Set(POPULAR.map(([source, target]) => pairSlug(source, target)))

export function isIndexablePair(pair: Pair) {
  if (POPULAR_SLUGS.has(pair.slug)) return true
  const common = COMMON_SETS[pair.category]
  return common.sources.has(pair.source) && common.targets.has(pair.target)
}

export function isTierOne(pair: Pair) {
  return POPULAR_SLUGS.has(pair.slug)
}

/* ------------------------------------------------------------------- copy -- */

function clamp(text: string, max: number) {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

function withBrand(title: string) {
  const branded = `${title} | ${SITE_NAME}`
  return branded.length <= 62 ? branded : title
}

export function formatNote(ext: string) {
  if (FORMAT_NOTES[ext]) return FORMAT_NOTES[ext]
  const info = catalogEntry(ext)
  if (info) return `${formatLabel(ext)} is a ${info.group.title.toLowerCase()} format from the ${info.family.label} family.`
  return `${formatLabel(ext)} is recognised by the ${SITE_NAME} format index.`
}

export function categoryFaqs(category: FileCategory, source?: string, target?: string): Faq[] {
  const copy = CATEGORY_COPY[category]
  const S = source ? formatLabel(source) : copy.label
  const T = target ? formatLabel(target) : 'other formats'
  return [
    {
      q: `Is the ${copy.label.toLowerCase()} converter free?`,
      a: `Yes. Converting ${S} to ${T} is free and unlimited, with no account, watermark or daily quota.`,
    },
    {
      q: 'Do my files get uploaded to a server?',
      a: `No. ${SITE_NAME} runs ${copy.engine} on your own device, so the file you pick never leaves your browser.`,
    },
    {
      q: `How large can ${/^[aeiou]/i.test(copy.label) ? 'an' : 'a'} ${copy.label.toLowerCase()} file be?`,
      a: `Each file can be up to ${copy.limitMb} MB. That limit keeps the conversion in memory on your device instead of on a server.`,
    },
    {
      q: 'Can I convert more than one file at a time?',
      a: 'Yes. Drop a batch, pick an output per file, and every completed conversion is offered as a separate download.',
    },
    {
      q: 'Does this work on phones and tablets?',
      a: 'It runs in any current version of Chrome, Edge, Firefox or Safari, including on iPhone, iPad and Android. Available video and audio outputs follow the codecs your browser exposes.',
    },
  ]
}

/* ------------------------------------------------------------------ pages -- */

const HOME_PATH = '/'
export const MULTI_PATH = '/converter/multi-format-image/'
const INDEX_PATH = '/converter/'
const VECTORIZER_PATH = '/vectorizer/'
const DEVICES_PATH = '/devices/'
const ID_TOOLS_PATH = '/id-tools/'
const PRIVACY_TOOLS_PATH = '/privacy-tools/'
const TOOLS_PATH = '/tools/'
const PDF_TOOLS_PATH = '/pdf-tools/'
const IMAGE_TOOLS_PATH = '/image-tools/'
const MEDIA_TOOLS_PATH = '/media-tools/'
const FINANCE_TOOLS_PATH = '/finance-tools/'
const TEXT_TOOLS_PATH = '/text-tools/'
const DESIGN_TOOLS_PATH = '/design-tools/'
const DATA_TOOLS_PATH = '/data-tools/'
const ABOUT_PATH = '/about/'
const PRIVACY_PATH = '/privacy/'
const ADVERTISE_PATH = '/advertise/'

function categoryHub(category: FileCategory): Page {
  const copy = CATEGORY_COPY[category]
  const pairs = PAIRS_BY_CATEGORY[category]
  const sources = Array.from(new Set(pairs.map((pair) => pair.source)))
  const topPairs = pairs.filter(isIndexablePair).sort((a, b) => Number(isTierOne(b)) - Number(isTierOne(a))).slice(0, 60)
  return {
    kind: 'category',
    path: categoryPath(category),
    title: withBrand(`${copy.label} Converter — ${pairs.length.toLocaleString('en-US')} Free Conversions`),
    description: clamp(`${pairs.length.toLocaleString('en-US')} free ${copy.label.toLowerCase()} conversions in your browser. ${SHORT_SUMMARY[category]}`, 158),
    h1: `${copy.label} converter`,
    intro: [copy.blurb, ...copy.notes],
    indexable: true,
    priority: 0.9,
    updated: UPDATED,
    crumbs: [{ label: 'Converters', href: INDEX_PATH }, { label: copy.label, href: categoryPath(category) }],
    links: [
      ...sources.slice(0, 70).map((ext) => ({ label: `${formatLabel(ext)} converter`, href: formatPath(ext) })),
      ...topPairs.map((pair) => ({ label: `${formatLabel(pair.source)} to ${formatLabel(pair.target)}`, href: pairPath(pair.source, pair.target) })),
    ],
    faqs: categoryFaqs(category, pairs[0]?.source, pairs[0]?.target),
    facts: [
      { label: 'Conversions', value: pairs.length.toLocaleString('en-US') },
      { label: 'Source formats', value: String(sources.length) },
      { label: 'Engine', value: copy.engine },
      { label: 'File size limit', value: `${copy.limitMb} MB per file` },
      { label: 'Upload', value: 'None — runs on your device' },
      { label: 'Price', value: 'Free, no account' },
    ],
    steps: [
      `Drop your ${copy.plural} onto the converter above, or choose files from your device.`,
      `Pick ${copy.label.toLowerCase()} output for each file — every compatible target is listed.`,
      'Download the finished files. Nothing was uploaded, so there is no queue or waiting room.',
    ],
    benefits: copy.benefits,
    category,
  }
}

function formatPage(ext: string): Page {
  const targets = targetsOf(ext)
  const sources = sourcesOf(ext)
  const category = (targets[0] ?? sources[0]).category
  const copy = CATEGORY_COPY[category]
  const S = formatLabel(ext)
  const isTargetOnly = targets.length === 0
  const linkList: PageLink[] = [
    ...targets.map((pair) => ({ label: `${S} to ${formatLabel(pair.target)}`, href: pairPath(pair.source, pair.target) })),
    ...sources.map((pair) => ({ label: `${formatLabel(pair.source)} to ${S}`, href: pairPath(pair.source, pair.target) })),
  ]

  return {
    kind: 'format',
    path: formatPath(ext),
    title: withBrand(isTargetOnly
      ? `Convert to ${S} — ${linkList.length} Free Converters`
      : `${S} Converter — Convert ${S} to ${targets.length} Formats`),
    description: clamp(`${isTargetOnly ? `${sources.length} formats convert to ${S}` : `${S} converts to ${targets.length} formats`} in the browser, free and without an upload. No account, no watermark, files stay on your device.`, 158),
    h1: isTargetOnly ? `Convert to ${S}` : `${S} converter`,
    intro: [
      formatNote(ext),
      isTargetOnly
        ? `${sources.length} formats convert to ${S} on this device using ${copy.engine}.`
        : `${targets.length} output formats are available from ${S}, using ${copy.engine}.`,
    ],
    indexable: true,
    priority: 0.8,
    updated: UPDATED,
    crumbs: [
      { label: 'Converters', href: INDEX_PATH },
      { label: copy.label, href: categoryPath(category) },
      { label: S, href: formatPath(ext) },
    ],
    links: linkList,
    faqs: [
      {
        q: `What can I convert ${S} to?`,
        a: targets.length
          ? `${S} converts to ${targets.map((pair) => formatLabel(pair.target)).join(', ')} in the browser.`
          : `${S} is an output format here; ${sources.length} input formats can produce it.`,
      },
      { q: `Is the ${S} converter free?`, a: `Yes — free, unlimited and without an account. ${SITE_NAME} is supported by a single small ad slot, not by selling your files.` },
      { q: 'Where does the conversion happen?', a: `On your device, using ${copy.engine}. No file is uploaded, which is why there is no queue and no download limit.` },
      { q: `How do I convert ${S} on a phone?`, a: `Open this page in Safari or Chrome on your phone, tap the upload area and pick a ${S} file from Files or Photos. The same limits apply as on a desktop.` },
      { q: `What is ${S}?`, a: formatNote(ext) },
    ],
    facts: [
      { label: 'Source conversions', value: String(targets.length) },
      { label: 'Target conversions', value: String(sources.length) },
      { label: 'Family', value: catalogEntry(ext)?.family.label ?? copy.label },
      { label: 'Group', value: catalogEntry(ext)?.group.title ?? copy.label },
      { label: 'Engine', value: copy.engine },
      { label: 'Privacy', value: 'Stays on your device' },
    ],
    steps: [
      `Choose a file you want to convert from or to ${S}.`,
      'Select the output format.',
      'Download the converted file. Nothing left your device.',
    ],
    benefits: copy.benefits,
    format: ext,
  }
}

function pairPage(pair: Pair): Page {
  const { source, target, category } = pair
  const copy = CATEGORY_COPY[category]
  const S = formatLabel(source)
  const T = formatLabel(target)
  const quality = pairQuality(source, target, category)
  const lead = `Convert ${S} to ${T} free in your browser.`
  const tail = 'Batch ready, zero uploads.'
  const body = lead.length + quality.length + tail.length + 2 <= 158 ? quality : SHORT_SUMMARY[category]
  const description = lead.length + body.length + tail.length + 2 <= 158
    ? `${lead} ${body} ${tail}`
    : `${lead} Free, batch-capable, and 100% client-side.`
  const batchTitle = `${S} to ${T} Converter — Free, Batch & Private`
  const title = withBrand(batchTitle).length <= 65
    ? withBrand(batchTitle)
    : withBrand(`${S} to ${T} Converter — Free & Private`)
  const indexable = isIndexablePair(pair)
  const sameSource = targetsOf(source).filter((other) => other.slug !== pair.slug).slice(0, 8)
  const sameTarget = sourcesOf(target).filter((other) => other.slug !== pair.slug).slice(0, 8)

  return {
    kind: 'pair',
    path: pairPath(source, target),
    title,
    description,
    h1: `${S} to ${T} converter`,
    intro: [
      `Convert ${S} to ${T} with zero uploads. ${SITE_NAME} runs ${copy.engine} inside this page, so your file never leaves your device.`,
      quality,
    ],
    indexable,
    priority: indexable ? (isTierOne(pair) ? 0.8 : 0.5) : 0,
    updated: UPDATED,
    crumbs: [
      { label: 'Converters', href: INDEX_PATH },
      { label: copy.label, href: categoryPath(category) },
      { label: `${S} to ${T}`, href: pairPath(source, target) },
    ],
    links: [
      ...sameTarget.map((other) => ({ label: `${formatLabel(other.source)} to ${T}`, href: pairPath(other.source, other.target) })),
      ...sameSource.map((other) => ({ label: `${S} to ${formatLabel(other.target)}`, href: pairPath(other.source, other.target) })),
      { label: `${copy.label} converter`, href: categoryPath(category) },
      { label: `${S} converter`, href: formatPath(source) },
      { label: `${T} converter`, href: formatPath(target) },
      { label: 'All converters', href: INDEX_PATH },
      { label: 'Image vectorizer', href: VECTORIZER_PATH },
    ],
    faqs: [
      {
        q: `How do I convert ${S} to ${T}?`,
        a: `Drop a ${S} file on this page, choose ${T} as the output, and download the result. The conversion runs on your device, so there is no upload step.`,
      },
      {
        q: `Is ${S} to ${T} free?`,
        a: `Yes. Every conversion on ${SITE_NAME} is free and unlimited — no account, no watermark and no daily cap.`,
      },
      {
        q: `Will converting ${S} to ${T} reduce quality?`,
        a: quality,
      },
      {
        q: `How large can my ${S} file be?`,
        a: `${copy.limitMb} MB per file. ${copy.notes[0]}.`,
      },
      {
        q: 'Can I convert several files at once?',
        a: 'Yes. Drop a batch of files, choose an output for each one, and download them as they finish.',
      },
      {
        q: `Does the converter work offline or on a phone?`,
        a: 'The page runs in any modern browser on desktop, Android, iPhone and iPad. Assets are cached after the first visit, and no file is ever sent over the network.',
      },
    ],
    facts: [
      { label: 'Input', value: `${S} · ${catalogEntry(source)?.family.label ?? copy.label}` },
      { label: 'Output', value: `${T} · ${catalogEntry(target)?.family.label ?? copy.label}` },
      { label: 'Engine', value: copy.engine },
      { label: 'File size limit', value: `${copy.limitMb} MB` },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [
      `Select or drop your ${S} file — it stays on this device.`,
      `Set the output to ${T}${category === 'image' ? ' and adjust the quality slider if you want a smaller file' : ''}.`,
      `Download the converted ${T}.`,
    ],
    benefits: copy.benefits,
    pair,
  }
}

function homePage(): Page {
  const popular = POPULAR
    .map(([source, target]) => pairFromSlug(pairSlug(source, target)))
    .filter((pair): pair is Pair => Boolean(pair))
    .slice(0, 24)

  return {
    kind: 'home',
    path: HOME_PATH,
    title: `${SITE_NAME} | Free Browser Tools`,
    description: SITE_TAGLINE,
    h1: 'Your browser. Your toolkit.',
    intro: [SITE_TAGLINE],
    indexable: true,
    priority: 1,
    updated: '2026-12-10',
    crumbs: [],
    links: [
      ...FILE_CATEGORIES.map((category) => ({ label: `${CATEGORY_COPY[category].label} converter`, href: categoryPath(category) })),
      ...popular.map((pair) => ({ label: `${formatLabel(pair.source)} to ${formatLabel(pair.target)}`, href: pairPath(pair.source, pair.target) })),
      { label: 'All converters', href: INDEX_PATH },
      { label: 'Device testing suite', href: DEVICES_PATH },
      { label: 'ID & exam prep suite', href: ID_TOOLS_PATH },
      { label: 'Privacy & security suite', href: PRIVACY_TOOLS_PATH },
      { label: 'Developer & everyday tools', href: TOOLS_PATH },
      { label: 'PDF toolkit', href: PDF_TOOLS_PATH },
      { label: 'Image toolkit', href: IMAGE_TOOLS_PATH },
      { label: 'Media toolkit', href: MEDIA_TOOLS_PATH },
      { label: 'Finance & calculators', href: FINANCE_TOOLS_PATH },
      { label: 'Text & writing tools', href: TEXT_TOOLS_PATH },
      { label: 'Design & CSS studio', href: DESIGN_TOOLS_PATH },
      { label: 'Data & sheets studio', href: DATA_TOOLS_PATH },
      { label: 'About', href: ABOUT_PATH },
      { label: 'Privacy', href: PRIVACY_PATH },
      { label: 'Advertise', href: ADVERTISE_PATH },
    ],
    faqs: [
      { q: 'What can I do with BuiltWhileBroke?', a: 'Convert files, test keyboards and other devices, prepare ID photos and signatures, and redact or encrypt documents.' },
      { q: 'Do I need to install anything?', a: 'The tools open in your browser. Device tests may ask for permission to use your camera or microphone.' },
    ],
    facts: [],
    steps: [],
    benefits: [],
  }
}

function multiExportPage(): Page {
  return {
    kind: 'index',
    path: MULTI_PATH,
    title: withBrand('Multi-format image converter — JPG, PNG and WebP'),
    h1: 'Multi-format image converter',
    description: 'Convert a single photo to JPG, PNG and WebP in one step. Download all three images in a ZIP file without sending photos to a server.',
    intro: ['Choose one image and save three versions in a ZIP archive.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [{label: 'Converters', href: INDEX_PATH}, {label: 'Multi-format image converter', href: MULTI_PATH}],
    links: [{label: 'File converter', href: INDEX_PATH}, {label: 'Image tools', href: IMAGE_TOOLS_PATH}],
    faqs: [{q: 'What happens to transparency?', a: 'PNG and WebP preserve transparent areas. JPG uses a white background.'}],
    facts: [{label: 'Output', value: 'ZIP'}],
    steps: ['Select one JPG, PNG or WebP image.', 'Download the ZIP and extract the three files.'],
    benefits: ['Local image processing'],
  }
}

function indexPage(): Page {
  const top = PAIRS.filter(isTierOne)
  return {
    kind: 'index',
    path: INDEX_PATH,
    title: withBrand(`All File Converters — ${CONVERSION_COUNT.toLocaleString('en-US')} Conversions`),
    description: clamp(`Browse every free converter: ${CONVERSION_COUNT.toLocaleString('en-US')} source-to-output pairs for images, video, audio, documents, spreadsheets, data, email, archives, subtitles and 3D.`, 158),
    h1: 'All file converters',
    intro: [
      `Every live conversion in one place: ${CONVERSION_COUNT.toLocaleString('en-US')} pairs across ${FILE_CATEGORIES.length} families.`,
      'Pick a family for context, a format page for everything one extension can do, or jump straight to a pair.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Converters', href: INDEX_PATH }],
    links: [
      { label: 'Multi-format image converter', href: MULTI_PATH },
      ...FILE_CATEGORIES.map((category) => ({ label: `${CATEGORY_COPY[category].label} converter`, href: categoryPath(category) })),
      { label: 'Image vectorizer', href: VECTORIZER_PATH },
      ...top.map((pair) => ({ label: `${formatLabel(pair.source)} to ${formatLabel(pair.target)}`, href: pairPath(pair.source, pair.target) })),
      ...LIVE_FORMATS.map((ext) => ({ label: `${formatLabel(ext)} converter`, href: formatPath(ext) })),
    ],
    faqs: [
      { q: 'How many conversions does the tool support?', a: `${CONVERSION_COUNT.toLocaleString('en-US')} source-to-output pairs are live today. Each one is listed on this page and has its own converter page.` },
      { q: 'Which conversion should I start with?', a: 'The most used are PNG to JPG, HEIC to JPG, PDF to PNG, MP4 to MP3, WAV to MP3, DOCX to TXT, XLSX to CSV and SRT to VTT. All of them run locally.' },
      { q: 'Why are some formats listed but not offered?', a: 'The format index recognises more extensions than any browser can decode. Only pairs with a real, tested writer are offered, so a format is never silently attempted and failed.' },
    ],
    facts: [
      { label: 'Live conversions', value: CONVERSION_COUNT.toLocaleString('en-US') },
      { label: 'Live formats', value: String(LIVE_FORMATS.length) },
      { label: 'File families', value: String(FILE_CATEGORIES.length) },
      { label: 'Upload required', value: 'No' },
    ],
    steps: [],
    benefits: [],
  }
}

function vectorizerPage(): Page {
  return {
    kind: 'vectorizer',
    path: VECTORIZER_PATH,
    title: withBrand('Image Vectorizer | PNG & JPG to SVG, DXF or PDF'),
    description: 'Trace PNG and JPG logos, sketches, or signatures into editable SVG, DXF outlines, or vector PDF. Convert images in batches directly in your browser.',
    h1: 'Image vectorizer',
    intro: ['Trace logos, sketches, and signatures into SVG, DXF, or vector PDF.'],
    indexable: true,
    priority: 0.8,
    updated: '2026-12-09',
    crumbs: [{ label: 'Image vectorizer', href: VECTORIZER_PATH }],
    links: [{ label: 'Image converter', href: categoryPath('image') }],
    faqs: [],
    facts: [],
    steps: [],
    benefits: [],
  }
}

export interface DeviceToolSeo {
  id: string
  name: string
  title: string
  description: string
  intro: string
  faqQ: string
  faqA: string
}

export const DEVICE_TOOLS_SEO: DeviceToolSeo[] = [
  {
    id: 'keyboard',
    name: 'Keyboard tester',
    title: 'Keyboard Tester — Key Rollover & Switch Check',
    description: 'Test every keyboard switch, modifier key, and simultaneous N-key rollover live in your browser with zero downloads or tracking.',
    intro: 'Verify physical key switches, check modifier combinations, and measure maximum N-key rollover (NKRO) directly in your browser.',
    faqQ: 'How does the keyboard rollover test work?',
    faqA: 'Hold multiple keys simultaneously; the tester counts active keydown events to report your keyboard’s live rollover limit.',
  },
  {
    id: 'mouse-double-click',
    name: 'Mouse double-click tester',
    title: 'Mouse Double-Click & Chatter Tester',
    description: 'Detect faulty mouse switches and unintended double-click chatter down to the millisecond on Left, Middle, and Right buttons.',
    intro: 'Measure exact millisecond intervals between consecutive clicks to spot failing microswitches causing accidental double-clicks.',
    faqQ: 'What threshold indicates mouse switch chatter?',
    faqA: 'A single physical click that fires two events under 80 ms usually indicates worn switch contacts or bounce chatter.',
  },
  {
    id: 'polling-rate',
    name: 'Mouse polling rate tester',
    title: 'Mouse Polling Rate Tester — Measure Hz Live',
    description: 'Measure your mouse USB or wireless report frequency from 125 Hz to 8000 Hz using coalesced pointer events in your browser.',
    intro: 'Move your mouse in smooth circles to read live, peak, and average hardware polling rate (Hz) using coalesced pointer events.',
    faqQ: 'Can browsers measure 1000 Hz or 8000 Hz mice?',
    faqA: 'Yes, Chromium-based desktop browsers expose getCoalescedEvents() so high-frequency mouse reports are counted without display-rate capping.',
  },
  {
    id: 'mic',
    name: 'Microphone tester',
    title: 'Microphone Tester — Live Gain, Waveform & Playback',
    description: 'Test your microphone input level, live audio waveform, sample rate, and record a local playback clip with zero server uploads.',
    intro: 'Inspect real-time RMS input gain, view your live microphone waveform, and record a quick local playback check.',
    faqQ: 'Is my microphone audio uploaded anywhere?',
    faqA: 'No. Audio stays in local browser memory via the Web Audio API and stops immediately when you click Stop Mic.',
  },
  {
    id: 'webcam',
    name: 'Webcam tester',
    title: 'Webcam Tester — Live Video, FPS & Snapshot',
    description: 'Preview your webcam feed, verify resolution and frame rate, switch cameras, toggle mirror mode, and save a local PNG snapshot.',
    intro: 'Check camera framing, lighting, resolution, and frame rate locally in your browser without joining a call.',
    faqQ: 'Can I switch between multiple cameras?',
    faqA: 'Yes. Once camera permission is granted, any connected USB or built-in cameras appear in the camera selector.',
  },
  {
    id: 'dead-pixel',
    name: 'Dead pixel tester',
    title: 'Dead Pixel Tester — Fullscreen Display Check',
    description: 'Inspect your monitor or laptop screen for dead, stuck, or hot subpixels across 9 fullscreen calibrated solid colors.',
    intro: 'Cycle through fullscreen black, white, RGB, CMY, and gray screens to spot dead or stuck pixels on any display.',
    faqQ: 'How do I tell a dead pixel from a stuck pixel?',
    faqA: 'A dead pixel stays black on white and color screens, while a stuck subpixel remains lit red, green, or blue on a black screen.',
  },
  {
    id: 'headphones',
    name: 'Headphone L/R tester',
    title: 'Headphone Left/Right Stereo Channel Tester',
    description: 'Test left and right headphone channels, stereo center balance, and run a 40 Hz to 14 kHz driver sweep using pure Web Audio.',
    intro: 'Verify left/right ear orientation, stereo balance, and driver frequency response with synthesized Web Audio tones.',
    faqQ: 'Does the headphone test need audio files?',
    faqA: 'No. It synthesizes pure sine waves and stereo panning directly in your browser using the Web Audio API.',
  },
  {
    id: 'gamepad',
    name: 'Gamepad & drift tester',
    title: 'Gamepad & Joystick Drift Tester',
    description: 'Check analog stick drift against a deadzone ring, test every button and trigger, and run dual-rumble on Xbox or PS5 controllers.',
    intro: 'Connect a USB or Bluetooth controller to inspect Left and Right stick resting drift, analog triggers, and button states.',
    faqQ: 'What counts as joystick stick drift?',
    faqA: 'If either stick rests outside the 0.08 center deadzone without being touched, your analog potentiometer or Hall sensor has drift.',
  },
  {
    id: 'refresh-rate',
    name: 'Screen refresh rate estimator',
    title: 'Screen Refresh Rate Estimator — Live Hz & Frame Time',
    description: 'Estimate your display refresh rate (60 Hz, 120 Hz, 144 Hz, 240 Hz), median frame time in ms, and frame pacing jitter.',
    intro: 'Measure display frame cadence via requestAnimationFrame to verify whether your monitor is running at 60 Hz, 120 Hz, or higher.',
    faqQ: 'Why does my 120 Hz screen sometimes show 60 Hz?',
    faqA: 'Browser battery-saver modes, Low Power Mode, or OS frame throttling can cap requestAnimationFrame to 60 Hz.',
  },
  {
    id: 'touchscreen',
    name: 'Touchscreen tester',
    title: 'Touchscreen Tester — Multi-Touch & Dead Zone Check',
    description: 'Test multi-finger touch points, drag continuity, stylus pressure, and screen dead zones on phones, tablets, and touch laptops.',
    intro: 'Draw with multiple fingers simultaneously to verify multi-touch tracking, coordinates, and dead zones on your touchscreen.',
    faqQ: 'How many simultaneous touches can it track?',
    faqA: 'It tracks as many simultaneous pointer IDs as your touchscreen hardware and browser report.',
  },
  {
    id: 'video-call-test',
    name: 'Video call readiness test',
    title: 'Video call readiness test online',
    description: 'Check camera, microphone and speakers before a video call. See your preview and sound level without sharing recordings.',
    intro: 'Before a meeting, check your framing, speak to see the microphone level move and play a tone to check your speakers.',
    faqQ: 'Does the test record my call?',
    faqA: 'No recording is made. Confirm each check to release the previous device, or stop to release everything.',
  },
]

const DEVICE_TOOL_BY_ID = new Map(DEVICE_TOOLS_SEO.map((t) => [t.id, t]))

export function deviceToolPath(id: string) {
  return `${DEVICES_PATH}${id}/`
}

function devicesPage(): Page {
  return {
    kind: 'devices',
    path: DEVICES_PATH,
    title: withBrand('Device Testing Suite — Keyboard, Mouse, Mic, Cam & Screen'),
    description: 'Test keyboard switches, mouse double-click, polling rate, mic, webcam, dead pixels, stereo headphones, gamepad drift, refresh rate and touch in your browser.',
    h1: 'Device testing suite',
    intro: [
      'Run hardware diagnostics locally in your browser: keyboard rollover, mouse switch chatter, polling rate, microphone, webcam, dead pixels, headphones, gamepad drift, screen refresh rate, and multi-touch.',
      'All sensor, camera, and audio streams stay on your device with zero uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Device testing suite', href: DEVICES_PATH }],
    links: [
      ...DEVICE_TOOLS_SEO.map((t) => ({ label: t.name, href: deviceToolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
      { label: 'About', href: ABOUT_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my webcam or microphone streams recorded?', a: 'No. Audio and camera streams stay in local browser memory only while the test is active and stop immediately when you close the test.' },
      { q: 'How accurate is the mouse polling rate tester?', a: 'It reads coalesced pointer events (`getCoalescedEvents`) so high-polling mice report accurately inside supported Chromium and desktop browsers.' },
      { q: 'Does the gamepad drift test work with Xbox and PS5 controllers?', a: 'Yes. Any standard USB or Bluetooth controller recognized by the browser Gamepad API displays live stick coordinates, deadzone drift, and buttons.' },
    ],
    facts: [
      { label: 'Diagnostic tools', value: String(TOOL_COUNTS['/devices/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [
      'Select any of the hardware tests from the grid.',
      'Grant camera or microphone permission only if you run those AV checks.',
      'Inspect live metrics and reset or stop streams anytime.',
    ],
    benefits: [
      'Hardware tests in one workspace',
      'No downloads, drivers, or accounts required',
      'Camera and mic permissions stay strictly local',
    ],
  }
}

function deviceToolPage(tool: DeviceToolSeo): Page {
  return {
    kind: 'devices',
    path: deviceToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [
      tool.intro,
      'Runs 100% locally in your browser with zero uploads, drivers, or signups.',
    ],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Device testing suite', href: DEVICES_PATH },
      { label: tool.name, href: deviceToolPath(tool.id) },
    ],
    links: [
      { label: 'All device tests', href: DEVICES_PATH },
      ...DEVICE_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: deviceToolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'Does this test upload any data?', a: 'No. All hardware checks run client-side in browser memory with zero network uploads.' },
    ],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: tool.id === 'video-call-test' ? ['Confirm the camera preview.', 'Speak and check the level meter.', 'Play the tone and confirm you hear it.'] : [
      `Use the ${tool.name.toLowerCase()} panel above.`,
      'Choose another device test from the navigation.',
    ],
    benefits: [
      'Instant browser-native diagnostics',
      'Zero uploads or external dependencies',
    ],
    deviceTool: tool.id,
  }
}

export interface IdToolSeo {
  id: string
  name: string
  title: string
  description: string
  intro: string
  faqQ: string
  faqA: string
  targetToolId?: string
  preset?: ToolPreset
}

export const ID_TOOLS_SEO: IdToolSeo[] = [
  {
    id: 'passport-photo',
    name: 'Passport photo maker',
    title: 'Passport Photo Maker — 35x45 mm & 2x2 in Cropper',
    description: 'Create 35x45 mm India/UK/Schengen or 2x2 in US passport photos with head alignment guides, background fill, and exact KB limits.',
    intro: 'Crop, zoom, and align passport or visa photos to official 35x45 mm or 2x2 in dimensions directly in your browser.',
    faqQ: 'Which passport photo sizes are included?',
    faqA: 'India/UK/Schengen (35x45 mm at 413x531 px), US (2x2 in at 600x600 px), Japan/China (33x48 mm), and custom pixel sizes.',
  },
  {
    id: 'signature-resizer',
    name: 'Signature resizer',
    title: 'Signature Resizer — UPSC, SSC, GATE & Exam Prep',
    description: 'Resize scanned signatures to exact pixel dimensions and 20 KB or 50 KB limits, with automatic paper-background whitening.',
    intro: 'Resize and clean scanned signatures for UPSC, SSC, GATE, JEE, and passport portals with pure white background cleanup.',
    faqQ: 'How does paper-background whitening work?',
    faqA: 'A luminance threshold converts off-white or gray scanned paper pixels to pure #ffffff while keeping dark ink sharp.',
  },
  {
    id: 'photo-signature-joiner',
    name: 'Photo and signature joiner',
    title: 'Photo and Signature Joiner — Combine Into One Image',
    description: 'Combine your passport photo and signature vertically or side-by-side into a single upload-ready JPG under your target KB size.',
    intro: 'Merge your photo and signature onto one clean white canvas for exam portals that require a single combined image.',
    faqQ: 'Can I cap the combined file size?',
    faqA: 'Yes. Set a target KB limit and the joiner automatically tunes JPEG quality to stay below your portal limit.',
  },
  {
    id: 'image-compressor',
    name: 'Image compressor (20KB / 50KB / 100KB)',
    title: 'Image Compressor to 20KB, 50KB or 100KB',
    description: 'Reduce a JPG or WebP photo for a form with a 20 KB, 50 KB or 100 KB file limit. Check the final file size before you submit.',
    intro: 'For a 50 KB limit, select 50 KB and check the size of your downloaded image. For several files, use the batch compressor.',
    faqQ: 'How does it hit an exact KB target?',
    faqA: 'It binary-searches JPEG or WebP quality (and gently scales down only if minimum quality still exceeds your target KB).',
  },
  {
    id: 'pdf-compressor',
    name: 'PDF compressor to target size',
    title: 'PDF Compressor to Target KB Size — Local Browser',
    description: 'Compress multi-page PDF documents to fit strict 100 KB, 200 KB, or 500 KB upload limits locally in your browser.',
    intro: 'Reduce PDF file size to meet strict 100 KB, 200 KB, or 500 KB portal limits without uploading sensitive documents.',
    faqQ: 'Are my PDFs uploaded to a server?',
    faqA: 'No. PDF pages are rendered and compressed locally in your browser memory using PDF.js.',
  },
  {
    id: 'visa-checker',
    name: 'Visa photo dimension checker',
    title: 'Visa Photo Dimension Checker — US, Schengen & UK',
    description: 'Verify pixel resolution, aspect ratio, file size limit, and light background corners for US DS-160, Schengen, UK, and Canada visas.',
    intro: 'Check your visa photo against official pixel, aspect ratio, file size, and corner-brightness rules before uploading.',
    faqQ: 'What does the visa checker inspect?',
    faqA: 'It checks minimum width/height pixels, aspect ratio tolerance, max KB size, and top-corner background brightness.',
  },
  {
    id: 'print-sheet',
    name: 'Passport photo printing sheet generator',
    title: 'Passport Photo Print Sheet Generator — 4x6 & A4',
    description: 'Arrange multiple passport photos onto 4x6 in, A4, or US Letter 300 DPI sheets with cut guides and export as PNG or Print PDF.',
    intro: 'Tile passport photos onto 4x6 in, A4, or Letter sheets at 300 DPI ready for home or photo-lab printing.',
    faqQ: 'Can I export the print sheet as a PDF?',
    faqA: 'Yes. Every generated sheet exports as both a high-resolution 300 DPI PNG and a ready-to-print PDF.',
  },
  {
    id: 'upload-validator',
    name: 'Document upload requirement validator',
    title: 'Document Upload Requirement Validator — Exam & Visa',
    description: 'Validate file extension, min/max KB size, and pixel dimensions against UPSC, SSC, and custom portal upload rules.',
    intro: 'Test any image or PDF against portal file-type, KB range, and pixel dimension rules before submitting your form.',
    faqQ: 'Can I customize the validation rules?',
    faqA: 'Yes. Pick a preset like UPSC or SSC, or edit the min/max KB and allowed extensions directly.',
  },
  {
    id: 'upsc-photo-resizer',
    name: 'UPSC photo resizer',
    title: 'UPSC Photo Resizer — Adjust Dimensions and File Size',
    description: 'Resize a photo locally for a UPSC application. Compare the result with your current notice before submitting.',
    intro: 'Use the starting size as an example and adjust it to the requirements of your application.',
    faqQ: 'What size does the UPSC portal require for photos?',
    faqA: 'Check the current notice for required dimensions, file size and live capture instructions. A saved image cannot replace live capture.',
    targetToolId: 'passport-photo',
    preset: { presetId: 'upsc', targetKb: 45 },
  },
  {
    id: 'ssc-photo-signature',
    name: 'SSC photo & signature resizer',
    title: 'SSC Photo & Signature Joiner — 20KB–50KB & 10KB–20KB',
    description: 'Resize SSC CGL/CHSL photos and whitened signatures locally in your browser to stay strictly inside portal KB limits.',
    intro: 'Crop passport photos and whiten scanned signatures to exact SSC exam specifications locally on your device.',
    faqQ: 'Are my exam photos or signatures uploaded?',
    faqA: 'No. Cropping, background whitening, and KB compression run entirely inside your browser tab.',
    targetToolId: 'photo-signature-joiner',
    preset: { presetId: 'ssc', targetKb: 45 },
  },
  {
    id: 'us-visa-photo',
    name: 'US visa DS-160 photo maker (2x2 in)',
    title: 'US Visa Photo Maker (2x2 in / 600x600 px) — Free & Local',
    description: 'Create 2x2 inch (600x600 to 1200x1200 px) US DS-160 visa & Green Card photos under 240 KB locally in your browser.',
    intro: 'Align head framing cleanly to official US State Department 2x2 inch square specifications with zero server uploads.',
    faqQ: 'Does it keep the file size under the 240 KB DS-160 cap?',
    faqA: 'Yes. Set the KB cap to 220 KB and export a square JPG that meets US visa portal requirements.',
    targetToolId: 'passport-photo',
    preset: { presetId: 'us', targetKb: 220 },
  },
  {
    id: 'application-checklist',
    name: 'Application file checklist',
    title: 'Application file checklist online',
    description: 'Check a photo, signature and PDF against separate file size and format rules before submitting an application.',
    intro: 'Enter the limits from your application form, then check the photo, signature and PDF separately.',
    faqQ: 'How do I choose the right limits?',
    faqA: 'Copy the minimum, maximum and format from the current application notice. The starting values are examples.',
  },
]

const ID_TOOL_BY_ID = new Map(ID_TOOLS_SEO.map((t) => [t.id, t]))

export function idToolPath(id: string) {
  return `${ID_TOOLS_PATH}${id}/`
}

function idToolsPage(): Page {
  return {
    kind: 'idTools',
    path: ID_TOOLS_PATH,
    title: withBrand('ID & Exam Prep Suite — Passport Photo, Signature & PDF KB'),
    description: 'Passport photo maker, signature resizer, photo/signature joiner, 20KB/50KB/100KB image & PDF compressor, print sheet & upload validator.',
    h1: 'ID & exam prep suite',
    intro: [
      'Prepare passport photos, exam signatures, exact-KB images and PDFs, 300 DPI print sheets, and validated uploads locally in your browser.',
      'Built for government, university, and visa portals with zero server uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'ID & exam prep suite', href: ID_TOOLS_PATH }],
    links: [
      ...ID_TOOLS_SEO.map((t) => ({ label: t.name, href: idToolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
      { label: 'Device testing suite', href: DEVICES_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my passport photos or documents uploaded?', a: 'No. Every crop, signature cleanup, PDF compression, and validation runs locally in your browser.' },
      { q: 'Can I compress images to 20 KB or 50 KB?', a: 'Yes. The image compressor binary-searches quality to fit under 20 KB, 50 KB, 100 KB, or any custom KB target.' },
    ],
    facts: [
      { label: 'Prep tools', value: String(TOOL_COUNTS['/id-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [
      'Pick any of the ID and exam prep tools.',
      'Upload your photo, signature, or PDF locally.',
      'Download the portal-ready output.',
    ],
    benefits: [
      '8 portal-ready ID & exam tools in one workspace',
      'Exact KB targeting for strict upload forms',
      'Zero server uploads or watermarks',
    ],
  }
}

function idToolPage(tool: IdToolSeo): Page {
  return {
    kind: 'idTools',
    path: idToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [
      tool.intro,
      'Runs 100% locally in your browser with zero uploads or signups.',
    ],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'ID & exam prep suite', href: ID_TOOLS_PATH },
      { label: tool.name, href: idToolPath(tool.id) },
    ],
    links: [
      ...(tool.id === 'image-compressor' ? [{ label: 'Batch compression under 50 KB', href: imageToolPath('compress-image-under-50kb') }] : []),
      { label: 'All ID & exam tools', href: ID_TOOLS_PATH },
      ...ID_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: idToolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'Is this tool private?', a: 'Yes. All processing happens locally in your browser with zero file uploads.' },
    ],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: tool.id === 'application-checklist' ? ['Enter the limits from your application.', 'Choose each file and review its result.', 'Replace only the files that fail.'] : [
      `Use the ${tool.name.toLowerCase()} panel above.`,
      'Download your output and verify against portal rules.',
    ],
    benefits: [
      'Instant browser-native processing',
      'Zero uploads or watermarks',
    ],
    idTool: tool.targetToolId ?? tool.id,
    preset: tool.preset,
  }
}

export interface PrivacyToolSeo {
  id: string
  name: string
  title: string
  description: string
  intro: string
  faqQ: string
  faqA: string
}

export const PRIVACY_TOOLS_SEO: PrivacyToolSeo[] = [
  {
    id: 'image-metadata-remover',
    name: 'Image metadata remover',
    title: 'Image Metadata & EXIF Remover — Strip GPS & Camera Data',
    description: 'Remove hidden EXIF camera tags, GPS coordinates, timestamps, and PNG text chunks from photos locally in your browser.',
    intro: 'Scrub EXIF camera model, GPS location, timestamps, and embedded text chunks from images before sharing online.',
    faqQ: 'How does the image metadata remover strip EXIF?',
    faqA: 'It re-encodes the image pixels onto a fresh HTML canvas, leaving behind all EXIF, IPTC, XMP, and GPS segments.',
  },
  {
    id: 'pdf-metadata-remover',
    name: 'PDF metadata remover',
    title: 'PDF Metadata Remover — Strip Author & Producer Info',
    description: 'Remove hidden PDF /Author, /Title, /Creator, /Producer, and timestamp metadata locally in your browser with zero uploads.',
    intro: 'Rebuild PDFs into a clean document with /Author, /Creator, /Producer, and creation dates removed.',
    faqQ: 'Does PDF metadata removal upload my document?',
    faqA: 'No. Pages are processed and rebuilt locally in your browser using PDF.js.',
  },
  {
    id: 'pdf-redaction',
    name: 'PDF redaction tool',
    title: 'PDF Redaction Tool — Permanent Blackout Boxes',
    description: 'Draw permanent black redaction boxes over sensitive PDF text or numbers and export a flattened PDF with zero recoverable text.',
    intro: 'Permanently black out sensitive names, account numbers, and addresses on PDF pages before sharing.',
    faqQ: 'Can redacted text still be copied from the exported PDF?',
    faqA: 'No. Redacted regions are burned onto flattened page images so underlying text cannot be selected or recovered.',
  },
  {
    id: 'face-blur',
    name: 'Face blurring tool',
    title: 'Face Blurring Tool — Auto-Detect & Manual Blur',
    description: 'Automatically detect faces (in supported browsers) or drag blur/pixelate boxes over faces and license plates locally.',
    intro: 'Protect identity in photos by blurring or pixelating faces locally before publishing.',
    faqQ: 'Does face blurring work if my browser lacks FaceDetector?',
    faqA: 'Yes. You can drag blur, pixelate, or solid blackout boxes over any face or region in every browser.',
  },
  {
    id: 'screenshot-censor',
    name: 'Screenshot sensitive info censor',
    title: 'Screenshot Censor — Blur & Pixelate Secrets',
    description: 'Pixelate, blur, or black out API keys, emails, tokens, and personal info in screenshots directly in your browser.',
    intro: 'Hide API keys, emails, and private numbers in screenshots with pixelate, blur, or blackout boxes.',
    faqQ: 'Which censor styles are supported?',
    faqA: 'Pixelate, Gaussian blur, and solid black redaction with adjustable strength and undo.',
  },
  {
    id: 'watermark',
    name: 'Document watermarking tool',
    title: 'Document Watermarking Tool — Images & Multi-Page PDFs',
    description: 'Stamp custom diagonal text watermarks onto images and multi-page PDFs with adjustable opacity and tiling locally.',
    intro: 'Add custom CONFIDENTIAL, DRAFT, or verification watermarks to images and multi-page PDFs.',
    faqQ: 'Can I watermark multi-page PDFs?',
    faqA: 'Yes. Every page of an uploaded PDF is stamped with your watermark text and exported as a new PDF.',
  },
  {
    id: 'file-encryption',
    name: 'File encryption & decryption',
    title: 'File Encryption & Decryption — AES-256-GCM Local Vault',
    description: 'Encrypt and decrypt any file with a password using browser-native Web Crypto AES-256-GCM and 250k-iteration PBKDF2-SHA256.',
    intro: 'Lock any file into an AES-256-GCM encrypted envelope (.bwbenc) or decrypt it locally with your password.',
    faqQ: 'What encryption standard is used?',
    faqA: 'Web Crypto AES-256-GCM with a random 16-byte salt, 12-byte IV, and 250,000-iteration PBKDF2-SHA256 key derivation.',
  },
  {
    id: 'image-metadata-viewer',
    name: 'Image metadata viewer',
    title: 'Image Metadata & EXIF Viewer — Inspect Camera & GPS',
    description: 'Inspect embedded EXIF camera make, model, ISO, exposure, software, GPS flags, and PNG text chunks locally.',
    intro: 'Check what hidden camera, software, timestamp, or GPS metadata is embedded inside your JPEG or PNG files.',
    faqQ: 'Are my photos uploaded to inspect EXIF?',
    faqA: 'No. The EXIF/TIFF binary parser reads bytes directly from your local file in browser memory.',
  },
  {
    id: 'checksum',
    name: 'Local file checksum verifier',
    title: 'File Checksum Verifier — SHA-256, SHA-512 & SHA-1',
    description: 'Compute SHA-256, SHA-384, SHA-512, and SHA-1 file checksums locally and verify against an expected hash.',
    intro: 'Generate cryptographic file digests locally via Web Crypto and verify downloads against published hashes.',
    faqQ: 'Which hash algorithms are computed?',
    faqA: 'SHA-256, SHA-384, SHA-512, and SHA-1 are computed simultaneously in browser memory.',
  },
  {
    id: 'pdf-password',
    name: 'PDF password protection',
    title: 'PDF Password Protection — Lock PDFs Locally',
    description: 'Protect PDF documents with an open password using standard PDF 1.4 RC4-128 encryption directly in your browser.',
    intro: 'Require a password to open sensitive PDFs using standard PDF 1.4 RC4-128 encryption.',
    faqQ: 'Do standard PDF viewers prompt for the password?',
    faqA: 'Yes. Preview, Chrome, Edge, and Adobe Acrobat prompt for the open password before displaying pages.',
  },
  {
    id: 'url-cleaner',
    name: 'URL tracking parameter remover',
    title: 'URL tracking parameter remover online',
    description: 'Clean a link by removing UTM tags and known advertising click IDs. Preview changes and copy the URL without visiting the site.',
    intro: 'Paste a campaign link to see which tracking fields can be dropped. Review the remaining query before sharing it.',
    faqQ: 'What stays in the link?',
    faqA: 'Unrelated query fields, repeated values and fragments stay in place. Review signed links before using a modified URL.',
  },
]

const PRIVACY_TOOL_BY_ID = new Map(PRIVACY_TOOLS_SEO.map((t) => [t.id, t]))

export function privacyToolPath(id: string) {
  return `${PRIVACY_TOOLS_PATH}${id}/`
}

function privacyToolsPage(): Page {
  return {
    kind: 'privacyTools',
    path: PRIVACY_TOOLS_PATH,
    title: withBrand('Privacy & Security Suite — EXIF, Redaction, AES & PDF Lock'),
    description: 'Strip EXIF and PDF metadata, redact PDFs, blur faces, censor screenshots, watermark docs, encrypt files (AES-256), verify checksums & lock PDFs.',
    h1: 'Privacy & security suite',
    intro: [
      'Local privacy and security tools: EXIF viewer & remover, PDF metadata scrubber, PDF redaction, face blur, screenshot censor, watermarking, AES-256-GCM encryption, checksums, and PDF password lock.',
      'All cryptographic and visual processing happens in your browser with zero uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Privacy & security suite', href: PRIVACY_TOOLS_PATH }],
    links: [
      ...PRIVACY_TOOLS_SEO.map((t) => ({ label: t.name, href: privacyToolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
      { label: 'ID & exam prep suite', href: ID_TOOLS_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my files or passwords ever sent to a server?', a: 'No. Web Crypto encryption, EXIF parsing, PDF redaction, and watermarking run strictly inside your browser.' },
      { q: 'What encryption does the file vault use?', a: 'AES-256-GCM with 250,000-iteration PBKDF2-SHA256 key derivation.' },
    ],
    facts: [
      { label: 'Security tools', value: String(TOOL_COUNTS['/privacy-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [
      'Pick any of the privacy and security tools.',
      'Drop your file or image locally.',
      'Download the cleaned, redacted, or encrypted result.',
    ],
    benefits: [
      'Zero-upload client-side security',
      'Standard AES-256-GCM & PDF RC4-128 support',
      'Permanent visual redaction and EXIF scrubbing',
    ],
  }
}

function privacyToolPage(tool: PrivacyToolSeo): Page {
  return {
    kind: 'privacyTools',
    path: privacyToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [
      tool.intro,
      'Runs 100% locally in your browser with zero uploads or tracking.',
    ],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Privacy & security suite', href: PRIVACY_TOOLS_PATH },
      { label: tool.name, href: privacyToolPath(tool.id) },
    ],
    links: [
      { label: 'All privacy & security tools', href: PRIVACY_TOOLS_PATH },
      ...PRIVACY_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: privacyToolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'Are files uploaded?', a: 'No. Everything runs locally in your browser memory.' },
    ],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: tool.id === 'url-cleaner' ? ['Paste an HTTP or HTTPS link.', 'Review the parameters to remove and copy the cleaned link.'] : [
      `Use the ${tool.name.toLowerCase()} panel above.`,
      'Download your processed file locally.',
    ],
    benefits: [
      'Instant browser-native execution',
      'Zero uploads or external APIs',
    ],
    privacyTool: tool.id,
  }
}

/* ----------------------------------------------------------- dev & pdf -- */

export interface SuiteToolSeo {
  id: string
  name: string
  title: string
  description: string
  intro: string
  faqQ: string
  faqA: string
  targetToolId?: string
  preset?: ToolPreset
}

export const DEV_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'json-formatter',
    name: 'JSON, YAML & data formatter',
    title: 'JSON Formatter & Data Converter — YAML, CSV, TOML & XML',
    description: 'Format, validate, and convert JSON, YAML, CSV, TSV, XML, and .ENV files or pasted text locally in your browser.',
    intro: 'Format JSON and bridge between YAML, CSV, TSV, XML, and .ENV in one click without uploading payloads.',
    faqQ: 'Is pasted JSON or .ENV data sent to a server?',
    faqA: 'No. All parsing and formatting runs locally in browser memory.',
  },
  {
    id: 'qr-code-generator',
    name: 'QR code generator',
    title: 'QR Code Generator — URL, Wi-Fi & vCard SVG/PNG',
    description: 'Generate custom QR codes for URLs, Wi-Fi networks, vCards, and text with instant SVG and high-res PNG downloads.',
    intro: 'Create scannable QR codes for links, Wi-Fi logins, and contact cards with custom colors and error correction.',
    faqQ: 'Do generated QR codes expire or track scans?',
    faqA: 'No. QR codes encode your text or URL directly with zero tracking redirects.',
  },
  {
    id: 'diff-checker',
    name: 'Text & code diff checker',
    title: 'Text & Code Diff Checker — Compare Files Locally',
    description: 'Compare two text, JSON, or code snippets side-by-side with line additions and removals highlighted in your browser.',
    intro: 'Spot line-by-line additions and deletions across configs, logs, or JSON payloads with optional whitespace ignoring.',
    faqQ: 'Can I compare sensitive configs or API responses?',
    faqA: 'Yes. Comparison runs locally in JavaScript with zero network requests.',
  },
  {
    id: 'regex-tester',
    name: 'Regex tester',
    title: 'Regex Tester — Live Match Highlights & Presets',
    description: 'Test JavaScript regular expressions against sample text with live match highlighting, flags, and common pattern presets.',
    intro: 'Validate regex patterns for emails, URLs, IPv4 addresses, dates, and hex colors with instant match counts.',
    faqQ: 'Which regex flavor is used?',
    faqA: 'Standard browser ECMAScript RegExp with support for g, i, m, and s flags.',
  },
  {
    id: 'hash-generator',
    name: 'Hash, Base64 & JWT decoder',
    title: 'SHA-256 Hash Generator, Base64 & JWT Decoder',
    description: 'Compute SHA-256/SHA-512 digests, encode or decode Base64, URL, and Hex strings, and inspect JWT tokens locally.',
    intro: 'Use browser Web Crypto for SHA digests, Base64/Hex transforms, and client-side JWT payload inspection.',
    faqQ: 'Is it safe to decode JWTs here?',
    faqA: 'Yes. Tokens are decoded strictly in your browser and never leave your device.',
  },
  {
    id: 'color-converter',
    name: 'Color & contrast converter',
    title: 'Color Converter — HEX, RGB, HSL, OKLCH & WCAG Contrast',
    description: 'Convert HEX, RGB, HSL, and OKLCH color values with live swatches and WCAG AA/AAA contrast ratio checks.',
    intro: 'Translate CSS colors across HEX, RGB, HSL, and OKLCH and verify foreground/background accessibility.',
    faqQ: 'Does it support modern OKLCH CSS colors?',
    faqA: 'Yes. Paste any HEX, RGB, HSL, or OKLCH value to convert across all formats.',
  },
  {
    id: 'unit-converter',
    name: 'Unit & timestamp converter',
    title: 'Unit & Unix Timestamp Converter — Bytes, Length & ISO',
    description: 'Convert SI/IEC data sizes, length, temperature, duration, and Unix epoch timestamps to ISO 8601 locally.',
    intro: 'Quickly convert KiB/MB, metric/imperial lengths, temperatures, and Unix seconds/milliseconds.',
    faqQ: 'Does the timestamp tool support milliseconds?',
    faqA: 'Yes. Both 10-digit Unix seconds and 13-digit milliseconds are handled automatically.',
  },
  {
    id: 'favicon-generator',
    name: 'Favicon & app icon generator',
    title: 'Favicon Generator — ICO, PNG 16–512, Apple Touch & Manifest',
    description: 'Generate favicon.ico, 16–512px PNGs, 180x180 apple-touch-icon.png, and manifest.webmanifest in one ZIP locally.',
    intro: 'Upload one square or rectangular logo to export a complete multi-size favicon and PWA icon bundle.',
    faqQ: 'What sizes are inside favicon.ico?',
    faqA: 'The generated favicon.ico bundles 16x16, 32x32, and 48x48 PNG-encoded icons.',
  },
  {
    id: 'password-generator',
    name: 'Password & passphrase generator',
    title: 'Password Generator — Strong Random Passwords & Passphrases',
    description: 'Generate cryptographically secure random passwords and diceware-style passphrases using Web Crypto locally.',
    intro: 'Use browser crypto.getRandomValues to create high-entropy passwords or memorable word passphrases.',
    faqQ: 'Are generated passwords stored or logged?',
    faqA: 'No. Passwords are generated strictly in browser memory and never leave your device.',
  },
  {
    id: 'word-counter',
    name: 'Word & character counter',
    title: 'Word Counter — Characters, Sentences & Reading Time',
    description: 'Count words, characters with and without spaces, sentences, paragraphs, and reading time locally in your browser.',
    intro: 'Paste essays, articles, or social posts to see live word, character, and reading-time metrics.',
    faqQ: 'How is reading time calculated?',
    faqA: 'Reading time uses an average pace of 225 words per minute.',
  },
  {
    id: 'image-resizer',
    name: 'Image resizer & rotator',
    title: 'Image Resizer & Rotator — Resize PNG, JPG & WebP Locally',
    description: 'Resize images to exact pixel dimensions with aspect-ratio lock, rotate 90°, and export WebP, JPG, or PNG locally.',
    intro: 'Adjust image width and height, rotate sideways photos, and export without uploading.',
    faqQ: 'Does resizing upload my photos?',
    faqA: 'No. Resizing and rotation run locally on HTML5 Canvas.',
  },
  {
    id: 'screen-recorder',
    name: 'Screen & mic recorder',
    title: 'Free Screen Recorder — No Watermark, Zero Uploads',
    description: 'Record your screen, window, or browser tab with optional microphone audio and download WebM locally.',
    intro: 'Capture tutorials, bug reports, or demos directly in your browser without installing extensions.',
    faqQ: 'Is there a recording time limit or watermark?',
    faqA: 'No watermarks and no artificial time limits; recordings stay in browser memory until downloaded.',
  },
  {
    id: 'invoice-generator',
    name: 'Invoice PDF generator',
    title: 'Free Invoice Generator — Download Clean PDF Locally',
    description: 'Create itemized invoices with tax and currency and export a crisp vector PDF directly in your browser.',
    intro: 'For example, one design at $1,200 and two reviews at $250 each give a subtotal of $1,700 before tax.',
    faqQ: 'Is my client or billing data saved anywhere?',
    faqA: 'No. Invoice PDFs are built locally in your browser with zero server storage.',
  },
  {
    id: 'qr-scanner',
    name: 'QR & barcode scanner',
    title: 'QR Code & Barcode Scanner Online — Camera & Image Upload',
    description: 'Scan QR codes and barcodes from an uploaded image or live webcam directly in your browser.',
    intro: 'Decode QR codes, EAN, UPC, and Code 128 barcodes locally using your camera or dropped images.',
    faqQ: 'Are scanned images or camera frames uploaded?',
    faqA: 'No. Barcode detection runs locally in your browser using the native BarcodeDetector API.',
  },
  {
    id: 'json-to-types',
    name: 'JSON to TypeScript, Zod & SQL',
    title: 'JSON to TypeScript, Zod & SQL Generator — Free & Local',
    description: 'Convert sample JSON into TypeScript interfaces, Zod schemas, or SQL CREATE TABLE statements instantly.',
    intro: 'Paste any JSON payload and generate clean TypeScript types, Zod validators, or SQL tables offline.',
    faqQ: 'Does this support nested JSON objects and arrays?',
    faqA: 'Yes. Nested objects are extracted into named interfaces or nested Zod schemas automatically.',
  },
  {
    id: 'timestamp-cron',
    name: 'Unix timestamp & cron explainer',
    title: 'Unix Timestamp Converter & Cron Expression Explainer',
    description: 'Convert Unix epoch timestamps to UTC/ISO/local dates and inspect 5-field cron schedules locally.',
    intro: 'Translate seconds or milliseconds to human dates and verify cron schedules in one tab.',
    faqQ: 'Does the timestamp converter support both seconds and milliseconds?',
    faqA: 'Yes. 10-digit seconds and 13-digit millisecond timestamps are detected automatically.',
  },
  {
    id: 'markdown-editor',
    name: 'Markdown live editor',
    title: 'Markdown Live Editor & HTML Exporter — Local & Private',
    description: 'Write Markdown with live preview and export clean HTML or .md files locally in your browser.',
    intro: 'Draft documentation, READMEs, or notes with split-pane live preview and instant export.',
    faqQ: 'Are my Markdown notes stored on a server?',
    faqA: 'No. Your text stays in browser memory and exports directly to your device.',
  },
  {
    id: 'uuid-generator',
    name: 'UUID, ULID & NanoID generator',
    title: 'Bulk UUID v4, ULID & NanoID Generator — Web Crypto',
    description: 'Generate bulk cryptographically random UUID v4, sortable ULID, and NanoID strings locally.',
    intro: 'Create 1 to 100 unique IDs at once using window.crypto.getRandomValues().',
    faqQ: 'Are generated IDs cryptographically random?',
    faqA: 'Yes. UUIDs use crypto.randomUUID() and ULID/NanoIDs use crypto.getRandomValues().',
  },
  {
    id: 'svg-to-jsx',
    name: 'SVG optimizer & React JSX converter',
    title: 'SVG Optimizer & SVG to React JSX Converter — Local & Free',
    description: 'Clean redundant SVG comments and metadata, minify markup, and convert SVGs into typed React JSX components locally.',
    intro: 'Paste or drop any SVG file to shrink bytes and copy a clean TypeScript React component instantly.',
    faqQ: 'Does it convert HTML attributes like class and stroke-width for React?',
    faqA: 'Yes. Attributes are automatically converted to camelCase React props (className, strokeWidth, fillRule) and wrapped in a clean TSX function.',
  },
  {
    id: 'utm-url-builder',
    name: 'UTM link builder & URL encoder',
    title: 'UTM Campaign Link Builder & URL Encoder/Decoder — Free',
    description: 'Build clean UTM tracking URLs (source, medium, campaign) and encode/decode URL query strings offline.',
    intro: 'Create error-free campaign URLs for launches, newsletters, and ads, or inspect encoded query parameters.',
    faqQ: 'Are my campaign URLs stored or tracked?',
    faqA: 'No. URL building and encoding run locally in your browser with zero server logging.',
  },
  {
    id: 'json-compare',
    name: 'JSON comparison',
    title: 'JSON comparison online',
    description: 'Compare two JSON documents by field, type and array position. Ignore object key order and view a readable list of changes.',
    intro: 'Paste two API responses to spot missing fields, changed values and differences between strings and numbers.',
    faqQ: 'Do reordered fields count as changes?',
    faqA: 'Object keys can appear in any order. Arrays are compared by position, so moving a value changes its entry.',
  },
]

const DEV_TOOL_BY_ID = new Map(DEV_TOOLS_SEO.map((t) => [t.id, t]))

export function toolPath(id: string) {
  return `${TOOLS_PATH}${id}/`
}

function toolsPage(): Page {
  return {
    kind: 'tools',
    path: TOOLS_PATH,
    title: withBrand('Developer & Everyday Tools — JSON, QR, Diff, Regex, Hash & Favicon'),
    description: 'Local-first developer tools: JSON/YAML formatter, QR generator, diff checker, regex tester, SHA-256/JWT, OKLCH color, units, and favicon pack.',
    h1: 'Developer & everyday tools',
    intro: [
      'Browser utilities: JSON/YAML formatter, QR generator, diff checker, regex tester, password generator, word counter, image resizer, screen recorder, invoice PDF, SHA-256/JWT, OKLCH color, units, favicon pack, Base64, timestamp, CSS box/grid, JSON schema, and UUID/ULID.',
      'Everything runs locally in your browser with zero uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Developer & everyday tools', href: TOOLS_PATH }],
    links: [
      ...DEV_TOOLS_SEO.map((t) => ({ label: t.name, href: toolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
      { label: 'PDF toolkit', href: PDF_TOOLS_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Do these developer tools send text or tokens anywhere?', a: 'No. Formatting, hashing, QR generation, and diffing run 100% locally in your browser.' },
    ],
    facts: [
      { label: 'Utilities', value: String(TOOL_COUNTS['/tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick a utility tab above.', 'Paste text, enter values, or upload a logo.', 'Copy or download the result locally.'],
    benefits: ['Zero server logging', 'Instant client-side execution', 'Free with no account'],
  }
}

function devToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'tools',
    path: toolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero uploads or tracking.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Developer & everyday tools', href: TOOLS_PATH },
      { label: tool.name, href: toolPath(tool.id) },
    ],
    links: [
      ...(tool.id === 'invoice-generator' ? [{ label: 'Quotation PDF generator', href: financeToolPath('quotation-generator') }] : []),
      { label: 'All developer tools', href: TOOLS_PATH },
      ...DEV_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: toolPath(t.id) })),
      { label: 'All converters', href: INDEX_PATH },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'Is anything uploaded?', a: 'No. Everything runs strictly in browser memory.' },
    ],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Use the ${tool.name.toLowerCase()} panel above.`, 'Copy or download your output locally.'],
    benefits: ['Instant browser-native execution', 'Zero uploads or external APIs'],
    devTool: tool.targetToolId ?? tool.id,
    preset: tool.preset,
  }
}

export const PDF_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'merge-pdf',
    name: 'Merge PDFs',
    title: 'Merge PDF Files Online Free — Local & Private',
    description: 'Combine multiple PDF files in any order directly in your browser without uploading sensitive documents.',
    intro: 'Add multiple PDF files, reorder them, and merge into a single lossless PDF locally.',
    faqQ: 'Does merging PDFs reduce text or image quality?',
    faqA: 'No. Pages are copied losslessly without re-rasterizing text or vector graphics.',
  },
  {
    id: 'split-pdf',
    name: 'Split & extract PDF pages',
    title: 'Split PDF & Extract Pages — Local Browser Tool',
    description: 'Extract selected pages or ranges into a new PDF or split every page into a ZIP archive locally.',
    intro: 'Preview page thumbnails, pick specific pages or ranges like 1-3, 5, and export instantly.',
    faqQ: 'Can I split every page into separate PDF files?',
    faqA: 'Yes. Click Split to ZIP to download each selected page as its own PDF inside one archive.',
  },
  {
    id: 'organize-pdf',
    name: 'Rotate & reorder PDF pages',
    title: 'Rotate, Reorder & Delete PDF Pages — Free & Local',
    description: 'Rotate PDF pages 90 degrees, rearrange page order, or delete unwanted pages directly in your browser.',
    intro: 'Fix sideways scans, reorder pages, and remove blank pages with zero file uploads.',
    faqQ: 'Are rotations lossless?',
    faqA: 'Yes. Page rotation metadata is updated directly without re-encoding page contents.',
  },
  {
    id: 'sign-pdf',
    name: 'Sign PDF',
    title: 'Sign PDF Online Free — Draw & Stamp Signature Locally',
    description: 'Draw your signature and place it onto any PDF page locally in your browser with zero uploads.',
    intro: 'Try a sample agreement first. Draw your initials, place them beside the signature line and reopen the exported PDF to check alignment.',
    faqQ: 'Is my signature or document uploaded?',
    faqA: 'No. Both the signature pad and PDF stamping run 100% locally in your browser.',
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    title: 'Compress PDF Online Free — Reduce File Size Locally',
    description: 'Shrink PDF file size directly in your browser with Low, Balanced, or High quality presets.',
    intro: 'Reduce bloated PDF scans and reports locally with real before-and-after byte savings.',
    faqQ: 'Does compressing a PDF upload my file?',
    faqA: 'No. All page rendering and re-encoding happens locally in your browser.',
  },
  {
    id: 'watermark-pdf',
    name: 'Watermark PDF',
    title: 'Add Watermark to PDF Online Free — Local & Private',
    description: 'Stamp custom diagonal or horizontal text watermarks across every PDF page in your browser.',
    intro: 'Customize watermark text, opacity, font size, and angle with zero server uploads.',
    faqQ: 'Can I adjust watermark opacity and angle?',
    faqA: 'Yes. Set opacity from 10% to 80% and toggle between diagonal and horizontal placement.',
  },
  {
    id: 'page-numbers',
    name: 'Add page numbers to PDF',
    title: 'Add Page Numbers to PDF Online Free — Local Tool',
    description: 'Insert formatted page numbers like 1 / N or Page 1 of N onto every PDF page locally.',
    intro: 'Pick header or footer alignment, starting number, and numbering style in seconds.',
    faqQ: 'Can I start page numbering from a number other than 1?',
    faqA: 'Yes. Set any starting number before stamping the PDF.',
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock PDF',
    title: 'Unlock Password-Protected PDF Online — Local Decryption',
    description: 'Remove a known open password from a protected PDF directly in your browser with zero uploads.',
    intro: 'Enter the current PDF password to save an unlocked copy locally on your device.',
    faqQ: 'Does this crack unknown PDF passwords?',
    faqA: 'No. You must provide the current password to decrypt and save an unlocked copy locally.',
  },
  {
    id: 'pdf-to-jpg',
    name: 'PDF to JPG / PNG',
    title: 'PDF to JPG & PNG Converter — Multi-Page ZIP Locally',
    description: 'Convert every PDF page to crisp JPG or PNG images and download as a ZIP locally.',
    intro: 'Choose JPG or PNG and resolution scale (1.5x, 2x, 3x) with zero file uploads.',
    faqQ: 'How are multi-page PDFs downloaded?',
    faqA: 'Single-page PDFs download as one image; multi-page PDFs download as a clean ZIP archive.',
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG / PNG to PDF',
    title: 'Images to PDF Converter — Combine JPG & PNG Locally',
    description: 'Combine multiple JPG, PNG, or WebP images into a single ordered PDF in your browser.',
    intro: 'Reorder images, pick Fit, A4, or US Letter sizing, and export one PDF offline.',
    faqQ: 'Can I reorder images before creating the PDF?',
    faqA: 'Yes. Move images up or down in the queue before generating the PDF.',
  },
  {
    id: 'crop-pdf',
    name: 'Crop & trim PDF margins',
    title: 'Crop PDF Pages & Trim Margins Online — Free & Local',
    description: 'Trim extra margins or crop PDF pages to 4x6 shipping labels directly in your browser with zero uploads.',
    intro: 'Set custom edge margins or pick 4x6 shipping label crop presets across every page locally.',
    faqQ: 'Are cropped PDFs rasterized or blurred?',
    faqA: 'No. CropBox coordinates are updated directly inside PDF page metadata without losing vector text crispness.',
  },
  {
    id: 'flatten-pdf',
    name: 'Flatten PDF forms & signatures',
    title: 'Flatten Fillable PDF Forms Online — Local & Secure',
    description: 'Turn editable PDF forms, stamps, and signatures into non-editable flat PDF pages locally with zero uploads.',
    intro: 'Lock interactive form fields and pasted signatures permanently before sending legal or HR PDFs.',
    faqQ: 'Why flatten a PDF before sending?',
    faqA: 'Flattening prevents recipients from editing form fields or moving pasted signatures while ensuring identical printing everywhere.',
  },
  {
    id: 'compress-pdf-under-100kb',
    name: 'Compress PDF under 100KB',
    title: 'Compress PDF Under 100KB Online Free — Local & Exact',
    description: 'Shrink multi-page PDF documents under strict 100 KB portal limits directly in your browser without uploading files.',
    intro: 'Automatically scale PDF quality locally until your document fits cleanly under 100 KB.',
    faqQ: 'How can a multi-page PDF stay under 100 KB?',
    faqA: 'Pages are rasterized cleanly and tuned with progressive JPEG quality until the final PDF size fits under 100 KB.',
    targetToolId: 'compress-pdf',
    preset: { targetKb: 100 },
  },
  {
    id: 'compress-pdf-under-200kb',
    name: 'Compress PDF under 200KB',
    title: 'Compress PDF Under 200KB Online Free — Fast & Private',
    description: 'Reduce PDF size under 200 KB for government portals, applications, and email attachments locally.',
    intro: 'Compress scanned PDFs and certificates cleanly under 200 KB with zero server uploads.',
    faqQ: 'Does compressing under 200 KB keep sensitive PDFs private?',
    faqA: 'Yes. PDF compression executes locally in your browser memory using WebAssembly.',
    targetToolId: 'compress-pdf',
    preset: { targetKb: 200 },
  },
  {
    id: 'scan-cleanup',
    name: 'Document scan cleanup',
    title: 'Document scan cleanup online',
    description: 'Straighten a photo of a document, reduce shadows and preview the page before saving it as a single PDF in your browser.',
    intro: 'Rotate a sideways receipt, lighten shadows and check that small print is readable before exporting the PDF.',
    faqQ: 'Can I edit the text?',
    faqA: 'The PDF contains an image. Try a lower correction level if a light pencil mark fades in the preview.',
  },
]

const PDF_TOOL_BY_ID = new Map(PDF_TOOLS_SEO.map((t) => [t.id, t]))

export function pdfToolPath(id: string) {
  return `${PDF_TOOLS_PATH}${id}/`
}

function pdfToolsPage(): Page {
  return {
    kind: 'pdfTools',
    path: PDF_TOOLS_PATH,
    title: withBrand('PDF Toolkit — Merge, Split, Rotate & Sign PDFs Locally'),
    description: 'Merge PDFs, split or extract pages, rotate and reorder pages, and sign PDFs directly in your browser with zero uploads.',
    h1: 'PDF toolkit',
    intro: [
      'Local PDF tools that keep contracts, resumes, and bank statements strictly on your device: Merge, Split, Organize, Sign, Compress, Watermark, Page Numbers, Unlock, PDF to Images, Images to PDF, Crop, and Flatten.',
      'All page manipulation runs locally in your browser.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'PDF toolkit', href: PDF_TOOLS_PATH }],
    links: [
      ...PDF_TOOLS_SEO.map((t) => ({ label: t.name, href: pdfToolPath(t.id) })),
      { label: 'PDF converter', href: formatPath('pdf') },
      { label: 'Privacy & security suite', href: PRIVACY_TOOLS_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my PDFs uploaded to a server?', a: 'No. Merging, splitting, rotating, and signing happen entirely inside your browser.' },
    ],
    facts: [
      { label: 'PDF tools', value: String(TOOL_COUNTS['/pdf-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick Merge, Split, Organize, or Sign PDF.', 'Select your PDF files locally.', 'Download the finished PDF.'],
    benefits: ['Lossless page copying', 'Private for sensitive documents', 'No watermarks or page limits'],
  }
}

function pdfToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'pdfTools',
    path: pdfToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero uploads or watermarks.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'PDF toolkit', href: PDF_TOOLS_PATH },
      { label: tool.name, href: pdfToolPath(tool.id) },
    ],
    links: [
      { label: 'All PDF tools', href: PDF_TOOLS_PATH },
      ...PDF_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: pdfToolPath(t.id) })),
      { label: 'PDF converter', href: formatPath('pdf') },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'Are there file size or page limits?', a: 'No artificial limits; processing depends only on your device memory.' },
    ],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Use the ${tool.name.toLowerCase()} panel above.`, 'Download your PDF locally.'],
    benefits: ['Lossless PDF output', 'Zero uploads or watermarks'],
    pdfTool: tool.targetToolId ?? tool.id,
    preset: tool.preset,
  }
}

export const IMAGE_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'compress-image',
    name: 'Batch image compressor',
    title: 'Compress Images Online Free — Batch WebP, JPG & PNG Locally',
    description: 'Compress multiple PNG, JPG, WebP, or AVIF images locally in your browser and download as a ZIP.',
    intro: 'Shrink image file sizes with a quality slider, per-file byte savings, and batch ZIP export.',
    faqQ: 'Are my photos uploaded to compress them?',
    faqA: 'No. Every image is re-encoded locally in your browser using HTML5 Canvas.',
  },
  {
    id: 'crop-image',
    name: 'Image cropper',
    title: 'Crop Image Online Free — 1:1, 16:9, Circle & Freeform',
    description: 'Crop PNG, JPG, and WebP photos to exact aspect ratios or circle cutouts locally in your browser.',
    intro: 'Pick 1:1, 16:9, 4:5, 9:16, Circle, or freeform coordinates and export a crisp PNG.',
    faqQ: 'Can I export a circular profile crop?',
    faqA: 'Yes. Select the Circle preset to export a transparent circular PNG.',
  },
  {
    id: 'screenshot-mockup',
    name: 'Screenshot mockup beautifier',
    title: 'Screenshot Mockup Generator — macOS Frames & Gradients',
    description: 'Wrap screenshots in macOS frames with gradient backgrounds, padding, and drop shadows locally.',
    intro: 'Turn raw screenshots into polished product visuals without Figma or uploading assets.',
    faqQ: 'What resolution is the exported mockup?',
    faqA: 'Mockups render at full native screenshot resolution plus your chosen padding.',
  },
  {
    id: 'transparent-png',
    name: 'Transparent PNG maker',
    title: 'Make Image Background Transparent Online — Free PNG Tool',
    description: 'Click any background color on a logo or graphic to turn it transparent with adjustable tolerance locally.',
    intro: 'Pick solid white or colored backdrops off PNG, JPG, or SVG exports with instant transparent PNG download.',
    faqQ: 'Does it work cleanly on logos and screenshots?',
    faqA: 'Yes. Sample any backdrop pixel and tune tolerance to remove clean solid backgrounds without uploading your logo.',
  },
  {
    id: 'color-palette',
    name: 'Image color palette extractor',
    title: 'Extract Color Palette from Image — HEX & CSS Swatches',
    description: 'Extract dominant brand colors from any photo or screenshot as copyable HEX, RGB, and CSS variables locally.',
    intro: 'Drop any reference image to extract top colors with one-click HEX and :root CSS variable export.',
    faqQ: 'Can I copy extracted colors as CSS custom properties?',
    faqA: 'Yes. Copy individual HEX codes or copy the complete :root CSS palette block in one click.',
  },
  {
    id: 'compress-image-under-50kb',
    name: 'Compress image under 50KB',
    title: 'Compress Image Under 50KB Online Free — JPG & WebP',
    description: 'Compress PNG, JPG, or WebP photos under 50 KB locally in your browser for forms and fast websites.',
    intro: 'Batch compress images cleanly under 50 KB using client-side Canvas quality tuning with ZIP export.',
    faqQ: 'Does compressing to 50 KB upload my images?',
    faqA: 'No. Every image runs locally inside HTML5 Canvas with zero uploads.',
    targetToolId: 'compress-image',
    preset: { targetKb: 50 },
  },
  {
    id: 'compress-image-under-100kb',
    name: 'Compress image under 100KB',
    title: 'Compress Image Under 100KB Online Free — Fast & Private',
    description: 'Reduce image size under 100 KB locally without quality guesswork or server limits.',
    intro: 'Shrink hero photos, banners, and documents under 100 KB locally with instant download.',
    faqQ: 'Which formats can I compress under 100 KB?',
    faqA: 'Upload PNG, JPG, WebP, or AVIF images and export compressed WebP or JPG outputs.',
    targetToolId: 'compress-image',
    preset: { targetKb: 100 },
  },
  {
    id: 'contact-sheet',
    name: 'Contact sheet maker',
    title: 'Contact sheet maker online',
    description: 'Arrange photos in a printable grid with filename labels. Choose the column count, preview the layout and download a PNG.',
    intro: 'Make a proof sheet from a photo shoot. Use the filenames under each thumbnail to find your selections later.',
    faqQ: 'How many photos fit on the sheet?',
    faqA: 'Select up to 36 photos. Each column adds 600 pixels to the output width and preserves the proportions of each photo.',
  },
]

const IMAGE_TOOL_BY_ID = new Map(IMAGE_TOOLS_SEO.map((t) => [t.id, t]))

export function imageToolPath(id: string) {
  return `${IMAGE_TOOLS_PATH}${id}/`
}

function imageToolsPage(): Page {
  return {
    kind: 'imageTools',
    path: IMAGE_TOOLS_PATH,
    title: withBrand('Image Toolkit — Compress, Crop & Frame Screenshots Locally'),
    description: 'Batch compress images, crop to aspect ratios or circles, beautify screenshots, convert formats, and trace to SVG locally.',
    h1: 'Image toolkit',
    intro: [
      'Client-side image utilities: Batch Image Compressor, Image Cropper, Screenshot Mockup Beautifier, plus direct links to Image Converter and Vectorizer.',
      'All processing runs locally in your browser with zero uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Image toolkit', href: IMAGE_TOOLS_PATH }],
    links: [
      ...IMAGE_TOOLS_SEO.map((t) => ({ label: t.name, href: imageToolPath(t.id) })),
      { label: 'Image converter', href: categoryPath('image') },
      { label: 'Image vectorizer', href: VECTORIZER_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my images uploaded to a server?', a: 'No. Compression, cropping, and mockup framing run 100% locally in your browser.' },
    ],
    facts: [
      { label: 'Image tools', value: String(TOOL_COUNTS['/image-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick Compress, Crop, or Mockup Frame.', 'Drop your images locally.', 'Download PNG, WebP, or ZIP.'],
    benefits: ['Batch ZIP export', 'Zero server uploads', 'Full-resolution canvas output'],
  }
}

function imageToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'imageTools',
    path: imageToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero uploads.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Image toolkit', href: IMAGE_TOOLS_PATH },
      { label: tool.name, href: imageToolPath(tool.id) },
    ],
    links: [
      { label: 'All image tools', href: IMAGE_TOOLS_PATH },
      ...IMAGE_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: imageToolPath(t.id) })),
      { label: 'Image converter', href: categoryPath('image') },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'Are there daily limits?', a: 'No. Process as many images as your device memory allows.' },
    ],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Drop your image in ${tool.name.toLowerCase()}.`, 'Download the output locally.'],
    benefits: ['Zero uploads', 'Instant browser processing'],
    imageTool: tool.targetToolId ?? tool.id,
    preset: tool.preset,
  }
}

export const MEDIA_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'trim-video',
    name: 'Trim & cut video',
    title: 'Trim Video Online Free — Fast Local MP4 & MOV Cutter',
    description: 'Cut MP4, MOV, WebM, and MKV video clips directly in your browser with lossless trim or re-encode.',
    intro: 'Set start and end timestamps and export a trimmed clip without uploading large videos.',
    faqQ: 'What does fast lossless cut do?',
    faqA: 'It copies video and audio streams without re-encoding, finishing in seconds on supported clips.',
  },
  {
    id: 'video-to-gif',
    name: 'Video to GIF maker',
    title: 'Video to GIF Converter Online — Custom FPS & Width Locally',
    description: 'Turn MP4, MOV, or WebM clips into crisp animated GIFs locally in your browser using FFmpeg.',
    intro: 'Pick clip start, duration, FPS (10–24), and width (360–720px) with palette optimization.',
    faqQ: 'Are my videos uploaded to make a GIF?',
    faqA: 'No. FFmpeg WebAssembly processes the clip entirely inside your browser.',
  },
  {
    id: 'extract-audio',
    name: 'Extract audio from video',
    title: 'Extract Audio from Video Online — MP4 to MP3 & WAV Locally',
    description: 'Pull the audio track out of MP4, MOV, WebM, or MKV videos as MP3, WAV, or M4A locally.',
    intro: 'Convert any video into a clean audio file without uploading gigabytes to a server.',
    faqQ: 'Which audio formats can I extract to?',
    faqA: 'Export as 192 kbps MP3, lossless WAV, or M4A (AAC).',
  },
  {
    id: 'trim-audio',
    name: 'Trim audio & add fade',
    title: 'Audio Trimmer & Cutter Online — MP3 & WAV with Fade Locally',
    description: 'Trim MP3, WAV, M4A, OGG, or FLAC audio files with optional 1-second fade in and fade out locally.',
    intro: 'Cut ringtones, podcasts, or voice clips in your browser with zero uploads.',
    faqQ: 'Can I add fade-in and fade-out effects?',
    faqA: 'Yes. Toggle the 1s fade in/out option before trimming.',
  },
  {
    id: 'compress-video',
    name: 'Compress video to target MB',
    title: 'Compress Video Online Free — Discord 8MB, WhatsApp 16MB Locally',
    description: 'Shrink MP4, MOV, or WebM videos to fit Discord 8 MB, WhatsApp 16 MB, or 25 MB email limits locally.',
    intro: 'Compress oversized phone or screen recordings cleanly to your target megabyte cap using browser FFmpeg.',
    faqQ: 'Does compressing video for Discord or WhatsApp upload my footage?',
    faqA: 'No. FFmpeg WebAssembly encodes the compressed MP4 directly inside your browser tab.',
  },
  {
    id: 'mute-video',
    name: 'Mute & remove audio from video',
    title: 'Remove Audio from Video Online Free — Mute MP4 & MOV',
    description: 'Strip audio tracks from MP4, MOV, WebM, or MKV videos losslessly in seconds inside your browser.',
    intro: 'Remove background noise or private speech cleanly with fast stream copy and zero quality loss.',
    faqQ: 'Does removing audio re-encode video frames?',
    faqA: 'No. Video frames copy directly with -c:v copy -an so muting finishes almost instantly.',
  },
  {
    id: 'compress-video-for-discord',
    name: 'Compress video for Discord (8MB)',
    title: 'Compress Video for Discord (Under 8MB) — Free & Offline',
    description: 'Compress MP4 or MOV clips under Discord 8 MB free upload limit locally in your browser without watermarks.',
    intro: 'Automatically scale video bitrate and resolution to stay cleanly under Discord 8 MB.',
    faqQ: 'Will the compressed clip upload to Discord without Nitro?',
    faqA: 'Yes. Targeting 8 MB outputs a standard H.264 MP4 compatible with Discord free uploads.',
    targetToolId: 'compress-video',
    preset: { targetMb: 8 },
  },
  {
    id: 'compress-video-for-whatsapp',
    name: 'Compress video for WhatsApp (16MB)',
    title: 'Compress Video for WhatsApp (Under 16MB) — Fast & Private',
    description: 'Shrink large videos under WhatsApp 16 MB limit directly on your device without server queues.',
    intro: 'Pre-configured 16 MB MP4 compression ready for crisp WhatsApp sharing.',
    faqQ: 'How fast does WhatsApp 16 MB compression run?',
    faqA: 'Short clips under 1 minute usually finish in seconds directly inside your browser.',
    targetToolId: 'compress-video',
    preset: { targetMb: 16 },
  },
  {
    id: 'audio-joiner',
    name: 'Audio joiner',
    title: 'Audio joiner online',
    description: 'Join audio clips in a custom order, listen to the combined track and download a stereo WAV file without uploading it.',
    intro: 'Put an intro, interview and closing clip in order, then listen to the transitions before saving the WAV.',
    faqQ: 'Which clips can I join?',
    faqA: 'Use audio your browser can decode. Keep each file under 50 MB and the combined recording under ten minutes.',
  },
]

const MEDIA_TOOL_BY_ID = new Map(MEDIA_TOOLS_SEO.map((t) => [t.id, t]))

export function mediaToolPath(id: string) {
  return `${MEDIA_TOOLS_PATH}${id}/`
}

function mediaToolsPage(): Page {
  return {
    kind: 'mediaTools',
    path: MEDIA_TOOLS_PATH,
    title: withBrand('Media Toolkit — Trim Video, Video to GIF & Extract Audio Locally'),
    description: 'Trim video clips, convert video to GIF, extract audio from video, trim audio, and convert video/audio formats locally.',
    h1: 'Media toolkit',
    intro: [
      'Local-first video and audio utilities powered by browser WebAssembly: Trim Video, Video to GIF, Extract Audio, and Trim Audio.',
      'All media processing runs locally on your device with zero uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Media toolkit', href: MEDIA_TOOLS_PATH }],
    links: [
      ...MEDIA_TOOLS_SEO.map((t) => ({ label: t.name, href: mediaToolPath(t.id) })),
      { label: 'Video converter', href: categoryPath('video') },
      { label: 'Audio converter', href: categoryPath('audio') },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my videos or audio files uploaded?', a: 'No. FFmpeg runs locally inside your browser tab.' },
    ],
    facts: [
      { label: 'Media tools', value: String(TOOL_COUNTS['/media-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick Trim Video, Video to GIF, Extract Audio, or Trim Audio.', 'Select a local media file.', 'Download the processed clip.'],
    benefits: ['Zero upload wait times', 'Private local FFmpeg WebAssembly', 'No watermarks'],
  }
}

function mediaToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'mediaTools',
    path: mediaToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero uploads.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Media toolkit', href: MEDIA_TOOLS_PATH },
      { label: tool.name, href: mediaToolPath(tool.id) },
    ],
    links: [
      { label: 'All media tools', href: MEDIA_TOOLS_PATH },
      ...MEDIA_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: mediaToolPath(t.id) })),
      { label: 'Video converter', href: categoryPath('video') },
      { label: 'Audio converter', href: categoryPath('audio') },
    ],
    faqs: [
      { q: tool.faqQ, a: tool.faqA },
      { q: 'What is the maximum file size?', a: 'Browser WebAssembly processing supports media files up to 128 MB.' },
    ],
    facts: [
      { label: 'Execution', value: 'FFmpeg WASM' },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Drop your media file into ${tool.name.toLowerCase()}.`, 'Download the output locally.'],
    benefits: ['Zero uploads', 'No watermarks'],
    mediaTool: tool.targetToolId ?? tool.id,
    preset: tool.preset,
  }
}

export const FINANCE_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'emi-calculator',
    name: 'Loan & EMI calculator',
    title: 'EMI & Loan Calculator Online — Monthly Payment & Interest',
    description: 'Calculate monthly EMI, total interest payable, and principal breakdown locally in your browser.',
    intro: 'Adjust loan amount, annual interest rate, and tenure to inspect monthly payments offline.',
    faqQ: 'Are my loan numbers saved or tracked?',
    faqA: 'No. All calculations run locally inside your browser tab.',
  },
  {
    id: 'sip-calculator',
    name: 'SIP & compound interest calculator',
    title: 'SIP & Compound Interest Calculator — Mutual Fund Returns',
    description: 'Project monthly SIP and lump-sum compound returns over any investment horizon.',
    intro: 'Compare invested capital against estimated compound returns in seconds.',
    faqQ: 'Can I combine monthly SIP with an initial lump sum?',
    faqA: 'Yes. Enter both monthly SIP and optional lump sum to project total maturity value.',
  },
  {
    id: 'gst-calculator',
    name: 'GST, tax & discount calculator',
    title: 'GST & Sales Tax Calculator — Add or Remove Tax Locally',
    description: 'Add or reverse-calculate GST / VAT tax slabs (5%, 12%, 18%, 28%) and percentage discounts.',
    intro: 'Compute net price, tax amount, and gross total for invoices or shopping instantly.',
    faqQ: 'Can I extract tax from a tax-inclusive price?',
    faqA: 'Yes. Switch the mode to Remove tax (-GST) to calculate the net base amount.',
  },
  {
    id: 'freelance-calculator',
    name: 'Freelance hourly & day rate calculator',
    title: 'Freelance Hourly & Day Rate Calculator — Free & Private',
    description: 'Calculate your ideal freelance hourly and day rate from target income, expenses, and tax buffer.',
    intro: 'Price client projects accurately based on billable hours, weeks off, and overhead.',
    faqQ: 'Does it factor in non-billable weeks and taxes?',
    faqA: 'Yes. Configure weeks off per year and your tax buffer percentage.',
  },
  {
    id: 'percentage-calculator',
    name: 'Percentage, discount & margin calculator',
    title: 'Percentage, Discount & Profit Margin Calculator — Free',
    description: 'Compute X% of Y, percentage change, sale discounts, and markup vs gross profit margin locally.',
    intro: 'Fast all-in-one percentage math for shopping discounts, analytics deltas, and SaaS pricing margins.',
    faqQ: 'What is the difference between markup and profit margin?',
    faqA: 'Markup divides profit by cost; gross margin divides profit by selling price. Both appear side by side.',
  },
  {
    id: 'compound-interest',
    name: 'Compound interest & CAGR calculator',
    title: 'Compound Interest & CAGR Calculator — Growth Visualizer',
    description: 'Project annual, quarterly, or monthly compounding returns, CAGR rate, and principal vs interest locally.',
    intro: 'Compare principal growth against compounding interest across custom compounding intervals.',
    faqQ: 'Can I switch between monthly, quarterly, and annual compounding?',
    faqA: 'Yes. Pick any compounding frequency to inspect exact final balance and effective annual yield.',
  },
  {
    id: 'quotation-generator',
    name: 'Quotation PDF generator',
    title: 'Quotation PDF generator online',
    description: 'Make a PDF quote with a client name, expiry date, item prices and currency. Check the total and download a local copy.',
    intro: 'Enter quantities and rates for a client project, choose a currency and set the date the offer expires.',
    faqQ: 'How are totals calculated?',
    faqA: 'Each quantity is multiplied by its unit price in cents. The total adds these amounts without extra tax or fees.',
  },
]

const FINANCE_TOOL_BY_ID = new Map(FINANCE_TOOLS_SEO.map((t) => [t.id, t]))

export function financeToolPath(id: string) {
  return `${FINANCE_TOOLS_PATH}${id}/`
}

function financeToolsPage(): Page {
  return {
    kind: 'financeTools',
    path: FINANCE_TOOLS_PATH,
    title: withBrand('Finance & Calculators — EMI, SIP, GST & Freelance Rate'),
    description: 'Local-first financial calculators: Loan EMI, SIP & compound interest, GST/tax, and freelance hourly rate.',
    h1: 'Finance & calculators',
    intro: [
      'Private, zero-tracking financial calculators: EMI & Loan, SIP & Compound Interest, GST / Tax & Discount, and Freelance Rate.',
      'All calculations run locally in your browser.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Finance & calculators', href: FINANCE_TOOLS_PATH }],
    links: [
      ...FINANCE_TOOLS_SEO.map((t) => ({ label: t.name, href: financeToolPath(t.id) })),
      { label: 'Invoice PDF generator', href: toolPath('invoice-generator') },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Is any financial data uploaded or logged?', a: 'No. Every calculator runs 100% client-side with zero tracking.' },
    ],
    facts: [
      { label: 'Calculators', value: String(TOOL_COUNTS['/finance-tools/']) },
      { label: 'Tracking', value: 'None' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick EMI, SIP, GST, or Freelance Rate.', 'Enter your numbers locally.', 'Inspect instant results.'],
    benefits: ['Zero telemetry', 'Instant recalculation', 'Multi-currency support'],
  }
}

function financeToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'financeTools',
    path: financeToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero tracking.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Finance & calculators', href: FINANCE_TOOLS_PATH },
      { label: tool.name, href: financeToolPath(tool.id) },
    ],
    links: [
      ...(tool.id === 'quotation-generator' ? [{ label: 'Invoice generator', href: toolPath('invoice-generator') }] : []),
      { label: 'All finance calculators', href: FINANCE_TOOLS_PATH },
      ...FINANCE_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: financeToolPath(t.id) })),
    ],
    faqs: [{ q: tool.faqQ, a: tool.faqA }],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Price', value: 'Free' },
    ],
    steps: tool.id === 'quotation-generator' ? ['Enter the business, client and expiry date.', 'Add line items and verify the total.', 'Download the quote.'] : [`Enter values in ${tool.name.toLowerCase()}.`, 'Review the instant breakdown.'],
    benefits: ['Private calculations', 'Zero ads or signups'],
    financeTool: tool.id,
  }
}

export const TEXT_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'text-cleaner',
    name: 'Text cleaner & line sorter',
    title: 'Text Cleaner Online — Remove Duplicate Lines, Empty Lines & Sort',
    description: 'Remove duplicate lines, strip empty lines, trim whitespace, and sort lines A–Z locally in your browser.',
    intro: 'Clean up messy lists, logs, and copy-pasted text with one-click line transforms.',
    faqQ: 'Is my text uploaded to clean it?',
    faqA: 'No. All line deduplication, sorting, and trimming happen locally in browser memory.',
  },
  {
    id: 'case-converter',
    name: 'Case & URL slug converter',
    title: 'Case & URL Slug Converter — Local Text Tool',
    description: 'Convert text between kebab-case slugs, snake_case, camelCase, PascalCase, CONSTANT_CASE, and Title Case.',
    intro: 'Paste any heading or identifier and copy all 8 case formats at once.',
    faqQ: 'Does it create SEO-friendly URL slugs?',
    faqA: 'Yes. The URL Slug / kebab-case output strips punctuation and joins lowercase words with hyphens.',
  },
  {
    id: 'lorem-generator',
    name: 'Lorem ipsum generator',
    title: 'Lorem Ipsum Generator — Paragraphs, Sentences & Words Locally',
    description: 'Generate clean placeholder paragraphs, sentences, or word counts instantly in your browser.',
    intro: 'Pick paragraphs, sentences, or words and copy clean placeholder text offline.',
    faqQ: 'Can I generate an exact number of words or paragraphs?',
    faqA: 'Yes. Choose the unit and enter any count from 1 to 50.',
  },
  {
    id: 'find-replace',
    name: 'Find & replace text',
    title: 'Find & Replace Text Online — Plain Text & Regex Locally',
    description: 'Search and replace across large text blocks with live match counts and optional regular expressions.',
    intro: 'Preview replacements side-by-side before applying or copying the cleaned text.',
    faqQ: 'Does Find & Replace support regular expressions?',
    faqA: 'Yes. Check the Regex option to match and replace using JavaScript regex patterns.',
  },
  {
    id: 'text-splitter',
    name: 'Text splitter by character count',
    title: 'Text splitter by character count online',
    description: 'Split long text into numbered parts at word boundaries. Set a character limit and copy individual parts or download all as text.',
    intro: 'Break a long announcement into smaller posts. Choose the maximum length and copy each part in order.',
    faqQ: 'What happens to very long words?',
    faqA: 'Words longer than the limit are split. Labels are separate from the copied text. Each Unicode code point counts once.',
  },
]

const TEXT_TOOL_BY_ID = new Map(TEXT_TOOLS_SEO.map((t) => [t.id, t]))

export function textToolPath(id: string) {
  return `${TEXT_TOOLS_PATH}${id}/`
}

function textToolsPage(): Page {
  return {
    kind: 'textTools',
    path: TEXT_TOOLS_PATH,
    title: withBrand('Text & Writing Tools — Cleaner, Case Converter, Slug & Find/Replace'),
    description: 'Local-first writing utilities: text cleaner, duplicate line remover, case & slug converter, Lorem Ipsum, and find/replace.',
    h1: 'Text & writing tools',
    intro: [
      'Fast browser text utilities: Text Cleaner, Case & Slug Converter, Lorem Ipsum Generator, and Find & Replace.',
      'Your text never leaves your browser tab.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Text & writing tools', href: TEXT_TOOLS_PATH }],
    links: [
      ...TEXT_TOOLS_SEO.map((t) => ({ label: t.name, href: textToolPath(t.id) })),
      { label: 'Word counter', href: toolPath('word-counter') },
      { label: 'Diff checker', href: toolPath('diff-checker') },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my documents or drafts uploaded?', a: 'No. Every text utility executes locally in browser memory.' },
    ],
    facts: [
      { label: 'Text tools', value: String(TOOL_COUNTS['/text-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick a text tool above.', 'Paste or type your text.', 'Copy the transformed output.'],
    benefits: ['Instant local transforms', 'Zero server logging'],
  }
}

function textToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'textTools',
    path: textToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero uploads.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Text & writing tools', href: TEXT_TOOLS_PATH },
      { label: tool.name, href: textToolPath(tool.id) },
    ],
    links: [
      { label: 'All text tools', href: TEXT_TOOLS_PATH },
      ...TEXT_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: textToolPath(t.id) })),
      { label: 'Word counter', href: toolPath('word-counter') },
    ],
    faqs: [{ q: tool.faqQ, a: tool.faqA }],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Paste text into ${tool.name.toLowerCase()}.`, 'Copy the result locally.'],
    benefits: ['Zero uploads', 'Instant output'],
    textTool: tool.id,
  }
}

export const DESIGN_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'css-gradient',
    name: 'CSS gradient builder',
    title: 'CSS Gradient Generator — Linear, Radial & Conic',
    description: 'Create linear, radial, and conic CSS gradients with live color stops and one-click CSS copy.',
    intro: 'Pick colors, angle, and gradient mode to copy clean production CSS.',
    faqQ: 'Which CSS gradient types are supported?',
    faqA: 'Linear, radial, and conic gradients with 2 or 3 color stops.',
  },
  {
    id: 'css-shadow-glass',
    name: 'Shadow & glassmorphism generator',
    title: 'Glassmorphism & Box Shadow CSS Generator — Live Preview',
    description: 'Tune backdrop blur, translucency, border radius, and shadow depth for frosted glass CSS cards.',
    intro: 'Adjust sliders visually and copy the full backdrop-filter and box-shadow CSS block.',
    faqQ: 'Does the generated CSS include Safari prefix support?',
    faqA: 'Yes. Both backdrop-filter and -webkit-backdrop-filter are included.',
  },
  {
    id: 'contrast-checker',
    name: 'WCAG color contrast checker',
    title: 'WCAG Color Contrast Checker — AA & AAA Accessibility Ratio',
    description: 'Test text and background color combinations against WCAG AA and AAA contrast requirements.',
    intro: 'Inspect exact contrast ratios and pass/fail badges for normal and large text.',
    faqQ: 'What ratio is needed for WCAG AA normal text?',
    faqA: 'WCAG AA requires at least 4.5:1 for normal text and 3.0:1 for large text.',
  },
  {
    id: 'svg-wave',
    name: 'SVG wave generator',
    title: 'SVG Wave Divider Generator — Download Clean SVG',
    description: 'Generate smooth SVG section divider waves with custom height, wave cycles, and color.',
    intro: 'Tweak wave parameters visually and copy or download the lightweight SVG file.',
    faqQ: 'Can I use the exported SVG commercially?',
    faqA: 'Yes. Generated SVGs are royalty-free procedural paths with no attribution required.',
  },
  {
    id: 'fluid-type',
    name: 'Fluid CSS clamp() calculator',
    title: 'CSS clamp() Fluid Typography Calculator — Responsive Font Scale',
    description: 'Calculate responsive CSS clamp() font-size rules between mobile and desktop viewports.',
    intro: 'Enter minimum/maximum font sizes and viewport widths to copy exact clamp() CSS.',
    faqQ: 'Why use clamp() for typography?',
    faqA: 'clamp() scales font sizes smoothly between viewports without writing multiple media queries.',
  },
  {
    id: 'css-grid-generator',
    name: 'CSS grid generator',
    title: 'CSS grid generator online',
    description: 'Preview a CSS grid with adjustable columns, rows and pixel gaps. Copy the matching grid layout for your stylesheet.',
    intro: 'Try three columns with a 16px gap, then adjust the layout and copy the CSS into your project.',
    faqQ: 'How do I use the CSS?',
    faqA: 'Apply the grid class to the parent container. Each direct child occupies a grid cell.',
  },
]

const DESIGN_TOOL_BY_ID = new Map(DESIGN_TOOLS_SEO.map((t) => [t.id, t]))

export function designToolPath(id: string) {
  return `${DESIGN_TOOLS_PATH}${id}/`
}

function designToolsPage(): Page {
  return {
    kind: 'designTools',
    path: DESIGN_TOOLS_PATH,
    title: withBrand('Design & CSS Studio — Gradients, Glassmorphism, Contrast & SVG Waves'),
    description: 'Local-first CSS and SVG generators: gradients, glassmorphism, WCAG contrast checker, SVG waves, and fluid clamp().',
    h1: 'Design & CSS studio',
    intro: [
      'Visual CSS and SVG generators: Gradient Builder, Glassmorphism & Shadow, WCAG Contrast Checker, SVG Wave Maker, and Fluid clamp().',
      'Runs 100% locally in your browser.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Design & CSS studio', href: DESIGN_TOOLS_PATH }],
    links: [
      ...DESIGN_TOOLS_SEO.map((t) => ({ label: t.name, href: designToolPath(t.id) })),
      { label: 'Color & OKLCH converter', href: toolPath('color-converter') },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Do these generators require an account or attribution?', a: 'No. Copy CSS or download SVGs freely with zero accounts.' },
    ],
    facts: [
      { label: 'Design tools', value: String(TOOL_COUNTS['/design-tools/']) },
      { label: 'Output', value: 'CSS / SVG' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick a CSS or SVG tool above.', 'Adjust sliders and colors.', 'Copy CSS or download SVG.'],
    benefits: ['Production-ready CSS', 'Clean SVG markup', 'Zero uploads'],
  }
}

function designToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'designTools',
    path: designToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Design & CSS studio', href: DESIGN_TOOLS_PATH },
      { label: tool.name, href: designToolPath(tool.id) },
    ],
    links: [
      { label: 'All design tools', href: DESIGN_TOOLS_PATH },
      ...DESIGN_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: designToolPath(t.id) })),
    ],
    faqs: [{ q: tool.faqQ, a: tool.faqA }],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Customize settings in ${tool.name.toLowerCase()}.`, 'Copy the CSS or SVG output.'],
    benefits: ['Instant visual preview', 'Copy-paste ready'],
    designTool: tool.id,
  }
}

export const DATA_TOOLS_SEO: SuiteToolSeo[] = [
  {
    id: 'table-viewer',
    name: 'CSV & JSON table viewer',
    title: 'CSV & JSON Table Viewer Online — Filter & Sort Locally',
    description: 'Inspect, search, filter, and sort CSV, TSV, and JSON tables directly in your browser without uploading data.',
    intro: 'Drop or paste sensitive CSV/JSON datasets to explore rows and sort columns offline.',
    faqQ: 'Is my CSV or JSON file uploaded?',
    faqA: 'No. Files are parsed and sorted strictly in browser memory.',
  },
  {
    id: 'chart-maker',
    name: 'Instant SVG chart maker',
    title: 'Chart Maker Online — CSV to Bar & Line SVG Locally',
    description: 'Turn CSV rows or label-value pairs into clean Bar or Line SVG charts directly in your browser.',
    intro: 'Paste data, pick Bar or Line chart, customize color, and download a crisp SVG.',
    faqQ: 'What format does the chart export?',
    faqA: 'Clean, scalable SVG ready for docs, slides, or web pages.',
  },
  {
    id: 'sql-formatter',
    name: 'SQL formatter & minifier',
    title: 'SQL Formatter & Minifier Online — Local & Private',
    description: 'Format, prettify, or minify SQL queries directly in your browser without exposing schema names.',
    intro: 'Clean up messy SELECT, JOIN, WHERE, and GROUP BY queries offline.',
    faqQ: 'Does formatting SQL send queries to a server?',
    faqA: 'No. SQL formatting runs locally in JavaScript with zero network calls.',
  },
  {
    id: 'csv-joiner',
    name: 'CSV joiner by column',
    title: 'CSV joiner by column online',
    description: 'Join two CSV files by matching unique key columns. Check duplicate and unmatched keys before downloading the merged rows.',
    intro: 'Match a product list with a price list by SKU. Each key must appear only once per file.',
    faqQ: 'Which rows will I get?',
    faqA: 'Only keys found in both files are exported. Leading zeros and case matter. Resolve duplicate keys before joining.',
  },
]

const DATA_TOOL_BY_ID = new Map(DATA_TOOLS_SEO.map((t) => [t.id, t]))

export function dataToolPath(id: string) {
  return `${DATA_TOOLS_PATH}${id}/`
}

function dataToolsPage(): Page {
  return {
    kind: 'dataTools',
    path: DATA_TOOLS_PATH,
    title: withBrand('Data & Sheets Studio — CSV Table Viewer, Chart Maker & SQL Formatter'),
    description: 'Local-first data utilities: interactive CSV/JSON table viewer, instant SVG chart maker, and SQL formatter.',
    h1: 'Data & sheets studio',
    intro: [
      'Private browser data tools: CSV/JSON Table Viewer, Instant SVG Chart Maker, and SQL Formatter.',
      'Explore sensitive spreadsheets and queries locally with zero uploads.',
    ],
    indexable: true,
    priority: 0.9,
    updated: '2026-12-12',
    crumbs: [{ label: 'Data & sheets studio', href: DATA_TOOLS_PATH }],
    links: [
      ...DATA_TOOLS_SEO.map((t) => ({ label: t.name, href: dataToolPath(t.id) })),
      { label: 'Data converter', href: categoryPath('data') },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my datasets or SQL queries uploaded?', a: 'No. Everything parses and renders locally inside your browser.' },
    ],
    facts: [
      { label: 'Data tools', value: String(TOOL_COUNTS['/data-tools/']) },
      { label: 'Upload required', value: 'No' },
      { label: 'Price', value: 'Free' },
    ],
    steps: ['Pick Table Viewer, Chart Maker, or SQL Formatter.', 'Drop or paste data locally.', 'Filter, sort, or export SVG.'],
    benefits: ['Safe for private CSVs', 'Zero server uploads'],
  }
}

function dataToolPage(tool: SuiteToolSeo): Page {
  return {
    kind: 'dataTools',
    path: dataToolPath(tool.id),
    title: withBrand(tool.title),
    description: tool.description,
    h1: tool.name,
    intro: [tool.intro, 'Runs 100% locally in your browser with zero uploads.'],
    indexable: true,
    priority: 0.85,
    updated: '2026-12-12',
    crumbs: [
      { label: 'Data & sheets studio', href: DATA_TOOLS_PATH },
      { label: tool.name, href: dataToolPath(tool.id) },
    ],
    links: [
      { label: 'All data tools', href: DATA_TOOLS_PATH },
      ...DATA_TOOLS_SEO.filter((t) => t.id !== tool.id).map((t) => ({ label: t.name, href: dataToolPath(t.id) })),
      { label: 'Data converter', href: categoryPath('data') },
    ],
    faqs: [{ q: tool.faqQ, a: tool.faqA }],
    facts: [
      { label: 'Execution', value: 'Browser-native' },
      { label: 'Price', value: 'Free' },
    ],
    steps: [`Load your data into ${tool.name.toLowerCase()}.`, 'Inspect or export locally.'],
    benefits: ['Zero uploads', 'Instant client-side processing'],
    dataTool: tool.id,
  }
}

function aboutPage(): Page {
  return {
    kind: 'about',
    path: ABOUT_PATH,
    title: withBrand('About BuiltWhileBroke — Free, Local-First File Tools'),
    description: 'BuiltWhileBroke builds small, local-first web tools. The converter runs entirely in your browser: no uploads, no account and no watermark.',
    h1: 'About BuiltWhileBroke',
    intro: [
      'BuiltWhileBroke is a small collection of utilities built around one rule: if the browser can do the work, the server does not need your file.',
      `The converter is the first product: ${CONVERSION_COUNT.toLocaleString('en-US')} live conversions across ${FILE_CATEGORIES.length} file families, powered by ImageMagick compiled to WebAssembly, WebCodecs and a set of hand-written parsers.`,
      'Every format listing on this site is checked against the engine lists, so the interface never offers a conversion that cannot be completed.',
    ],
    indexable: true,
    priority: 0.4,
    updated: UPDATED,
    crumbs: [{ label: 'About', href: ABOUT_PATH }],
    links: [
      { label: 'All converters', href: INDEX_PATH },
      { label: 'Privacy', href: PRIVACY_PATH },
      { label: 'Advertise', href: ADVERTISE_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'How is the site paid for?', a: 'A single small ad slot, and only for visitors on the free allowance. Conversion is never gated behind payment.' },
      { q: 'Who builds it?', a: 'An independent developer. The stack is React, TypeScript and Vite, with the conversion engines running client-side.' },
    ],
    facts: [
      { label: 'Founded', value: '2026' },
      { label: 'Products', value: 'All-Type Converter' },
      { label: 'Stack', value: 'React 19, TypeScript, Vite, WebAssembly' },
    ],
    steps: [],
    benefits: [],
  }
}

function privacyPage(): Page {
  return {
    kind: 'privacy',
    path: PRIVACY_PATH,
    title: withBrand('Privacy — Your Files Never Leave Your Device'),
    description: 'The converter runs locally in your browser. Files are never uploaded, stored or analysed, and no account is required.',
    h1: 'Privacy policy',
    intro: [
      'Zero uploads, 100% private: files you convert with BuiltWhileBroke are read and written in your browser. There is no upload endpoint, so your documents, photos and recordings are never transmitted to a server.',
      'The page loads static assets and a single ad slot. It does not use an account, does not fingerprint you for conversion and does not keep a copy of your output.',
    ],
    indexable: true,
    priority: 0.4,
    updated: UPDATED,
    crumbs: [{ label: 'Privacy', href: PRIVACY_PATH }],
    links: [
      { label: 'About', href: ABOUT_PATH },
      { label: 'All converters', href: INDEX_PATH },
      { label: 'Home', href: HOME_PATH },
    ],
    faqs: [
      { q: 'Are my files uploaded?', a: 'No. Conversion runs on your device through WebAssembly and WebCodecs. There is no server-side conversion path to upload to.' },
      { q: 'Do you store converted files?', a: 'No. Outputs are created as in-memory blobs and downloaded directly from your browser. Nothing is kept after you close the tab.' },
      { q: 'What is collected?', a: 'Anonymous page analytics and the ad slot described on this page. File names, contents and conversion output are never sent anywhere.' },
    ],
    facts: [
      { label: 'Uploads', value: 'None' },
      { label: 'Storage of files', value: 'None' },
      { label: 'Account', value: 'Not required' },
    ],
    steps: [],
    benefits: [],
  }
}

function advertisePage(): Page {
  return {
    kind: 'advertise',
    path: ADVERTISE_PATH,
    title: withBrand('Advertise on BuiltWhileBroke — $29/mo Sponsor Slots'),
    description: 'Sponsor BuiltWhileBroke across 9,100+ local-first converter, PDF, dev, and exam tool pages. $29/mo flat, self-serve checkout, instant activation.',
    h1: 'Sponsor BuiltWhileBroke',
    intro: [
      'Reach developers, designers, students, and builders using local-first file converters, PDF utilities, dev tools, and finance calculators.',
      'Your card renders site-wide in the left or right sponsor rail across 9,100+ pages with instant Dodo Payments checkout and automatic UTM referral attribution.',
    ],
    indexable: true,
    priority: 0.6,
    updated: UPDATED,
    crumbs: [{ label: 'Advertise', href: ADVERTISE_PATH }],
    links: [
      { label: 'Home', href: HOME_PATH },
      { label: 'All converters', href: INDEX_PATH },
      { label: 'About', href: ABOUT_PATH },
    ],
    faqs: [
      { q: 'How many pages does my ad appear on?', a: 'Every active sponsor card renders site-wide across the home page, all 12 tool suites, and 9,100+ converter and format pages.' },
      { q: 'How fast does my ad go live?', a: 'Immediately after Dodo Payments checkout completes. Your title, tagline, destination URL, and 96x96 logo appear across all slots automatically.' },
      { q: 'How do click analytics work?', a: 'Outbound links automatically include utm_source=builtwhilebroke and slot ID so you see direct referral traffic in your analytics.' },
      { q: 'How do I cancel or update billing?', a: 'Subscriptions renew monthly via Dodo Payments. You can cancel or manage billing anytime through the customer portal link in your receipt email.' },
    ],
    facts: [
      { label: 'Price', value: '$29 / month' },
      { label: 'Placement', value: 'Site-wide (9,100+ pages)' },
      { label: 'Slots', value: '6 total (3 left, 3 right)' },
    ],
    steps: [],
    benefits: ['Site-wide visibility', 'Auto UTM tracking', 'Cancel anytime'],
  }
}

function notFoundPage(path: string): Page {
  return {
    kind: 'notFound',
    path,
    title: withBrand('Page not found'),
    description: 'That conversion does not exist. Browse every live file converter instead.',
    h1: 'Page not found',
    intro: ['That URL does not match a live conversion. The link may be outdated, or the format may not have an in-browser engine.'],
    indexable: false,
    priority: 0,
    updated: UPDATED,
    crumbs: [],
    links: [
      { label: 'All converters', href: INDEX_PATH },
      { label: 'Home', href: HOME_PATH },
      ...FILE_CATEGORIES.map((category) => ({ label: `${CATEGORY_COPY[category].label} converter`, href: categoryPath(category) })),
    ],
    faqs: [],
    facts: [],
    steps: [],
    benefits: [],
  }
}

// A preset landing page opens the same tool with different settings.
function toolCount(entries: { id: string; targetToolId?: string }[]) {
  return new Set(entries.map(entry => entry.targetToolId ?? entry.id)).size
}

export const TOOL_COUNTS = {
  '/devices/': toolCount(DEVICE_TOOLS_SEO),
  '/id-tools/': toolCount(ID_TOOLS_SEO),
  '/privacy-tools/': toolCount(PRIVACY_TOOLS_SEO),
  '/tools/': toolCount(DEV_TOOLS_SEO),
  '/pdf-tools/': toolCount(PDF_TOOLS_SEO),
  '/image-tools/': toolCount(IMAGE_TOOLS_SEO),
  '/media-tools/': toolCount(MEDIA_TOOLS_SEO),
  '/finance-tools/': toolCount(FINANCE_TOOLS_SEO),
  '/text-tools/': toolCount(TEXT_TOOLS_SEO),
  '/design-tools/': toolCount(DESIGN_TOOLS_SEO),
  '/data-tools/': toolCount(DATA_TOOLS_SEO),
}

/* ------------------------------------------------------------------ routes -- */

export function normalizePath(input: string) {
  let path = (input.split('?')[0].split('#')[0] || '/').replace(/\/{2,}/g, '/')
  if (!path.startsWith('/')) path = `/${path}`
  try {
    path = decodeURIComponent(path)
  } catch {
    return '/'
  }
  if (path !== '/' && !path.endsWith('/')) path = `${path}/`
  return path.toLowerCase()
}

export function pageFor(path: string): Page {
  const normalized = normalizePath(path)
  if (normalized === HOME_PATH) return homePage()
  if (normalized === MULTI_PATH) return multiExportPage()
  if (normalized === INDEX_PATH) return indexPage()
  if (normalized === VECTORIZER_PATH) return vectorizerPage()
  if (normalized === DEVICES_PATH) return devicesPage()
  if (normalized === ID_TOOLS_PATH) return idToolsPage()
  if (normalized === PRIVACY_TOOLS_PATH) return privacyToolsPage()
  if (normalized === TOOLS_PATH) return toolsPage()
  if (normalized === PDF_TOOLS_PATH) return pdfToolsPage()
  if (normalized === IMAGE_TOOLS_PATH) return imageToolsPage()
  if (normalized === MEDIA_TOOLS_PATH) return mediaToolsPage()
  if (normalized === FINANCE_TOOLS_PATH) return financeToolsPage()
  if (normalized === TEXT_TOOLS_PATH) return textToolsPage()
  if (normalized === DESIGN_TOOLS_PATH) return designToolsPage()
  if (normalized === DATA_TOOLS_PATH) return dataToolsPage()
  if (normalized === ABOUT_PATH) return aboutPage()
  if (normalized === PRIVACY_PATH) return privacyPage()
  if (normalized === ADVERTISE_PATH) return advertisePage()

  const privacyToolMatch = /^\/privacy-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (privacyToolMatch) {
    const tool = PRIVACY_TOOL_BY_ID.get(privacyToolMatch[1])
    if (tool) return privacyToolPage(tool)
    return notFoundPage(normalized)
  }

  const idToolMatch = /^\/id-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (idToolMatch) {
    const tool = ID_TOOL_BY_ID.get(idToolMatch[1])
    if (tool) return idToolPage(tool)
    return notFoundPage(normalized)
  }

  const toolMatch = /^\/tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (toolMatch) {
    const tool = DEV_TOOL_BY_ID.get(toolMatch[1])
    if (tool) return devToolPage(tool)
    return notFoundPage(normalized)
  }

  const pdfToolMatch = /^\/pdf-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (pdfToolMatch) {
    const tool = PDF_TOOL_BY_ID.get(pdfToolMatch[1])
    if (tool) return pdfToolPage(tool)
    return notFoundPage(normalized)
  }

  const imageToolMatch = /^\/image-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (imageToolMatch) {
    const tool = IMAGE_TOOL_BY_ID.get(imageToolMatch[1])
    if (tool) return imageToolPage(tool)
    return notFoundPage(normalized)
  }

  const mediaToolMatch = /^\/media-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (mediaToolMatch) {
    const tool = MEDIA_TOOL_BY_ID.get(mediaToolMatch[1])
    if (tool) return mediaToolPage(tool)
    return notFoundPage(normalized)
  }

  const financeToolMatch = /^\/finance-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (financeToolMatch) {
    const tool = FINANCE_TOOL_BY_ID.get(financeToolMatch[1])
    if (tool) return financeToolPage(tool)
    return notFoundPage(normalized)
  }

  const textToolMatch = /^\/text-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (textToolMatch) {
    const tool = TEXT_TOOL_BY_ID.get(textToolMatch[1])
    if (tool) return textToolPage(tool)
    return notFoundPage(normalized)
  }

  const designToolMatch = /^\/design-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (designToolMatch) {
    const tool = DESIGN_TOOL_BY_ID.get(designToolMatch[1])
    if (tool) return designToolPage(tool)
    return notFoundPage(normalized)
  }

  const dataToolMatch = /^\/data-tools\/([a-z0-9-]+)\/$/.exec(normalized)
  if (dataToolMatch) {
    const tool = DATA_TOOL_BY_ID.get(dataToolMatch[1])
    if (tool) return dataToolPage(tool)
    return notFoundPage(normalized)
  }

  const deviceMatch = /^\/devices\/([a-z0-9-]+)\/$/.exec(normalized)
  if (deviceMatch) {
    const tool = DEVICE_TOOL_BY_ID.get(deviceMatch[1])
    if (tool) return deviceToolPage(tool)
    return notFoundPage(normalized)
  }

  const pairMatch = /^\/convert\/([a-z0-9]+)-to-([a-z0-9]+)\/$/.exec(normalized)
  if (pairMatch) {
    const pair = pairFromSlug(`${pairMatch[1]}-to-${pairMatch[2]}`)
    if (pair) return pairPage(pair)
    return notFoundPage(normalized)
  }

  const categoryMatch = /^\/converter\/([a-z0-9]+)\/$/.exec(normalized)
  if (categoryMatch) {
    const category = SLUG_CATEGORIES.get(categoryMatch[1])
    if (category) return categoryHub(category)
    return notFoundPage(normalized)
  }

  const formatMatch = /^\/format\/([a-z0-9.+-]+)\/$/.exec(normalized)
  if (formatMatch) {
    const ext = formatFromSlug(formatMatch[1])
    if (ext) return formatPage(ext)
    return notFoundPage(normalized)
  }

  return notFoundPage(normalized)
}

export function canonicalFor(page: Page) {
  return absoluteUrl(page.path)
}

/** Every indexable page, in the order the sitemap should list it. */
export function allPages(): Page[] {
  return [
    homePage(),
    indexPage(),
    multiExportPage(),
    vectorizerPage(),
    devicesPage(),
    ...DEVICE_TOOLS_SEO.map(deviceToolPage),
    idToolsPage(),
    ...ID_TOOLS_SEO.map(idToolPage),
    privacyToolsPage(),
    ...PRIVACY_TOOLS_SEO.map(privacyToolPage),
    toolsPage(),
    ...DEV_TOOLS_SEO.map(devToolPage),
    pdfToolsPage(),
    ...PDF_TOOLS_SEO.map(pdfToolPage),
    imageToolsPage(),
    ...IMAGE_TOOLS_SEO.map(imageToolPage),
    mediaToolsPage(),
    ...MEDIA_TOOLS_SEO.map(mediaToolPage),
    financeToolsPage(),
    ...FINANCE_TOOLS_SEO.map(financeToolPage),
    textToolsPage(),
    ...TEXT_TOOLS_SEO.map(textToolPage),
    designToolsPage(),
    ...DESIGN_TOOLS_SEO.map(designToolPage),
    dataToolsPage(),
    ...DATA_TOOLS_SEO.map(dataToolPage),
    ...FILE_CATEGORIES.map(categoryHub),
    ...LIVE_FORMATS.map(formatPage),
    ...PAIRS.map(pairPage),
    aboutPage(),
    privacyPage(),
    advertisePage(),
  ]
}

