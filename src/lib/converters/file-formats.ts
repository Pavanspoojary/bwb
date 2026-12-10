import { catalogEntry, type FormatGroup } from './catalog.ts'

/**
 * What each engine can actually do.
 *
 * These lists are the contract between the UI and the converters: a format in
 * `inputs` will be attempted, a format in `outputs` has a verified writer. The
 * catalog (`catalog.ts`) is much larger — everything in it that has no engine is
 * recognised and labelled, but never silently offered as a conversion.
 */

/** Writable by ImageMagick and verified to read back (see tests/raster.test.mjs). */
export const IMAGE_OUTPUTS = [
  'png', 'jpeg', 'webp', 'avif', 'gif', 'bmp', 'ico', 'tiff', 'jxl', 'jp2', 'j2k',
  'j2c', 'jpc', 'qoi', 'tga', 'icb', 'vda', 'vst', 'pcx', 'dcx', 'pict', 'pct',
  'sgi', 'ras', 'sun', 'wpg', 'dib', 'pbm', 'pgm', 'ppm', 'pnm', 'pam', 'dds',
  'fits', 'fts', 'miff', 'cin', 'dpx', 'vicar', 'hdr', 'exr', 'pfm', 'jng', 'mng',
  'xbm', 'xpm', 'wbmp', 'aai', 'ase', 'avs', 'bmp2', 'bmp3', 'cur', 'farbfeld',
  'fl32', 'gif87', 'icon', 'icn', 'pgx', 'phm', 'picon', 'ptif', 'mtv', 'viff',
] as const

/** Decoders compiled into the wasm build. Some are read-only (RAW, HEIC, XCF…). */
const IMAGE_INPUTS_EXTRA = [
  'heic', 'heif', 'svg', 'svgz', 'apng', 'psd', 'psb', 'cr2', 'cr3', 'crw', 'nef', 'nrw', 'arw', 'srf',
  'sr2', 'dng', 'raf', 'orf', 'rw2', 'srw', 'pef', 'dcr', 'kdc', 'k25',
  '3fr', 'fff', 'iiq', 'mrw', 'erf', 'mef', 'mos', 'x3f', 'xcf',
  'cut', 'rle', 'mpc', 'jnx', 'jps', 'mpo', 'otb', 'dcm',
] as const

export const IMAGE_INPUTS = [...IMAGE_OUTPUTS, ...IMAGE_INPUTS_EXTRA] as const
export type RasterFormat = typeof IMAGE_INPUTS[number]
export type ImageOutput = typeof IMAGE_OUTPUTS[number] | 'pdf' | 'svg'

export const VIDEO_INPUTS = ['mp4', 'm4v', 'mov', 'mkv', 'webm', 'mpeg', 'ts', 'mts', 'm2ts', 'm2t', 'avi', 'flv', 'wmv', 'asf', 'vob', 'ogv', '3gp', '3g2', 'mxf'] as const
/** Video containers also write audio-only files, so a clip can be stripped to its soundtrack. */
export const VIDEO_CONTAINERS = ['mp4', 'webm', 'mov', 'mkv', 'm4v', 'avi', 'flv', 'wmv', 'ogv', 'ts', '3gp', 'mpg', 'gif'] as const

export const AUDIO_INPUTS = ['mp3', 'wav', 'm4a', 'm4b', 'aac', 'adts', 'flac', 'ogg', 'oga', 'opus', 'mka', 'aiff', 'aifc', 'caf', 'wma', 'ac3', 'eac3', 'dts', 'amr', 'au', 'snd', 'mp2', 'mpa'] as const
export const AUDIO_OUTPUTS = ['mp3', 'wav', 'm4a', 'm4r', 'aac', 'ogg', 'flac', 'opus', 'aiff', 'caf', 'wma', 'ac3', 'au', 'mp2'] as const
export const VIDEO_OUTPUTS = [...VIDEO_CONTAINERS, ...AUDIO_OUTPUTS] as const

export type MediaOutput = typeof VIDEO_OUTPUTS[number] | typeof AUDIO_OUTPUTS[number]

export const DOCUMENT_INPUTS = [
  'pdf', 'txt', 'text', 'md', 'markdown', 'html', 'htm', 'xhtml', 'rtf', 'docx',
  'odt', 'epub', 'fb2', 'pptx', 'pptm', 'ppsx', 'ppsm', 'potx', 'potm', 'odp',
  'otp', 'fodp',
] as const
export const DOCUMENT_OUTPUTS = ['pdf', 'txt', 'md', 'html', 'json', 'png', 'jpeg', 'webp', 'docx', 'odt', 'epub', 'rtf'] as const

export const LEGACY_SPREADSHEETS = ['xls', 'xlsb', 'xlt', 'numbers', 'slk', 'dif', 'dbf'] as const
export const SPREADSHEET_INPUTS = ['xlsx', 'xlsm', 'xltx', 'xltm', 'ods', 'ots', 'fods', ...LEGACY_SPREADSHEETS] as const
export const LEGACY_WORKBOOK_OUTPUTS = ['xls', 'xlsb', 'slk', 'dif', 'dbf', 'fods'] as const
export const WORKBOOK_OUTPUTS = ['xlsx', 'ods', ...LEGACY_WORKBOOK_OUTPUTS] as const
export type WorkbookOutput = typeof WORKBOOK_OUTPUTS[number]

export function isWorkbookOutput(format: string): format is WorkbookOutput {
  return (WORKBOOK_OUTPUTS as readonly string[]).includes(format)
}

export const SPREADSHEET_OUTPUTS = ['csv', 'tsv', 'json', 'md', 'html', 'xml', ...WORKBOOK_OUTPUTS] as const

export const DATA_INPUTS = [
  'json', 'json5', 'jsonc', 'csv', 'tsv', 'yaml', 'yml', 'xml', 'env', 'toml',
  'ini', 'properties', 'props', 'ndjson', 'jsonl', 'sql',
] as const
export const DATA_OUTPUTS = [
  'json', 'json5', 'jsonc', 'csv', 'tsv', 'yaml', 'xml', 'env', 'toml', 'ini',
  'properties', 'ndjson', 'sql', 'md', 'html', 'pdf', ...WORKBOOK_OUTPUTS,
] as const

export const EMAIL_INPUTS = ['eml', 'emlx', 'mbox', 'mbx', 'vcf', 'vcard', 'ics', 'ical', 'ifb', 'vcs'] as const
export const EMAIL_OUTPUTS = ['txt', 'json', 'html', 'md', 'pdf'] as const

export const EXTENDED_ARCHIVE_INPUTS = ['7z', 'rar', 'cbr', 'cb7', 'tbz', 'tbz2', 'txz', 'cpio', 'ar', 'deb', 'cab', 'iso'] as const

export const ARCHIVE_INPUTS = [
  'zip', 'jar', 'war', 'ear', 'apk', 'xapk', 'apks', 'ipa', 'aab', 'xpi', 'crx',
  'whl', 'egg', 'nupkg', 'vsix', 'kmz', '3mf', 'cbz', 'cbt', 'gz', 'gzip', 'tgz',
  'tar', ...EXTENDED_ARCHIVE_INPUTS,
] as const
export const ARCHIVE_OUTPUTS = ['zip', 'tar', 'tgz', 'gz', 'txt'] as const

export const SUBTITLE_INPUTS = ['srt', 'vtt', 'ass', 'ssa', 'sbv', 'sub', 'lrc', 'ttml', 'dfxp', 'smi', 'sami'] as const
export const SUBTITLE_OUTPUTS = ['srt', 'vtt', 'ass', 'sbv', 'ttml', 'lrc', 'txt'] as const

export const MESH_INPUTS = ['obj', 'stl', 'ply', 'gltf', 'glb'] as const
export const MESH_OUTPUTS = ['obj', 'stl', 'ply', 'gltf', 'glb'] as const

export const FILE_GROUPS = {
  image: {
    label: 'Images',
    engine: 'ImageMagick (WebAssembly)',
    inputs: IMAGE_INPUTS,
    outputs: [...IMAGE_OUTPUTS, 'pdf', 'svg'],
    default: 'webp',
  },
  video: {
    label: 'Video',
    engine: 'WebCodecs + FFmpeg (WebAssembly)',
    inputs: VIDEO_INPUTS,
    outputs: VIDEO_OUTPUTS,
    default: 'mp4',
  },
  audio: {
    label: 'Audio',
    engine: 'WebCodecs + FFmpeg (WebAssembly)',
    inputs: AUDIO_INPUTS,
    outputs: AUDIO_OUTPUTS,
    default: 'mp3',
  },
  document: {
    label: 'Documents',
    engine: 'PDF.js + document parsers',
    inputs: DOCUMENT_INPUTS,
    outputs: DOCUMENT_OUTPUTS,
    default: 'txt',
  },
  spreadsheet: {
    label: 'Spreadsheets',
    engine: 'Local spreadsheet parsers + SheetJS',
    inputs: SPREADSHEET_INPUTS,
    outputs: SPREADSHEET_OUTPUTS,
    default: 'csv',
  },
  data: {
    label: 'Data',
    engine: 'Local serialisers',
    inputs: DATA_INPUTS,
    outputs: DATA_OUTPUTS,
    default: 'json',
  },
  email: {
    label: 'Email & calendars',
    engine: 'Local MIME / vCard / iCalendar parsers',
    inputs: EMAIL_INPUTS,
    outputs: EMAIL_OUTPUTS,
    default: 'txt',
  },
  archive: {
    label: 'Archives',
    engine: 'ZIP / TAR / GZIP + libarchive (WebAssembly)',
    inputs: ARCHIVE_INPUTS,
    outputs: ARCHIVE_OUTPUTS,
    default: 'zip',
  },
  subtitle: {
    label: 'Subtitles',
    engine: 'Caption parsers',
    inputs: SUBTITLE_INPUTS,
    outputs: SUBTITLE_OUTPUTS,
    default: 'srt',
  },
  mesh: {
    label: '3D meshes',
    engine: 'Mesh parsers',
    inputs: MESH_INPUTS,
    outputs: MESH_OUTPUTS,
    default: 'stl',
  },
} as const

export type FileCategory = keyof typeof FILE_GROUPS

export const FILE_CATEGORIES = Object.keys(FILE_GROUPS) as FileCategory[]

export const ALIASES: Record<string, string> = {
  jpg: 'jpeg', jpe: 'jpeg', jfif: 'jpeg', tif: 'tiff', aseprite: 'ase', ff: 'farbfeld',
  mpg: 'mpeg', mpe: 'mpeg', qt: 'mov', '3gpp2': '3g2', oga: 'ogg', aif: 'aiff', yml: 'yaml', markdown: 'md',
  htm: 'html', jsonl: 'ndjson', props: 'properties', text: 'txt', gzip: 'gz', svgz: 'svgz', jpm: 'jp2',
  jpt: 'jp2', '3gpp': '3gp', '3g2': '3g2', theme: 'ini',
}

export function normalizeExtension(ext: string) {
  return Object.hasOwn(ALIASES, ext) ? ALIASES[ext] : ext
}

export function fileExtension(name: string) {
  const lower = name.toLowerCase()
  if (lower.endsWith('.tar.gz')) return 'tgz'
  if (lower.endsWith('.tar.bz2')) return 'tbz2'
  if (lower.endsWith('.tar.xz')) return 'txz'
  const dot = lower.lastIndexOf('.')
  return dot < 0 ? '' : lower.slice(dot + 1)
}

export function formatLabel(format: string) {
  return format === 'jpeg' ? 'JPG' : format === 'env' ? '.ENV' : format.toUpperCase()
}

export function formatsFor(category: FileCategory, source: string) {
  const canonical = normalizeExtension(source)
  const outputs = (FILE_GROUPS[category].outputs as readonly string[]).filter((format) => format !== canonical)
  if (category === 'document' && source !== 'pdf') {
    return outputs.filter((format) => format !== 'png' && format !== 'jpeg' && format !== 'webp')
  }
  return outputs
}

export function fileCategory(source: string): FileCategory | undefined {
  return FILE_CATEGORIES.find((category) =>
    (FILE_GROUPS[category].inputs as readonly string[]).includes(source)
  )
}

export interface FormatInfo {
  /** Extension as given, lower-cased. */
  ext: string
  group: FormatGroup
  family: string
  /** Engine family, when this format can be converted in the browser. */
  category?: FileCategory
}

export function formatInfo(nameOrExt: string): FormatInfo | undefined {
  const ext = normalizeExtension(fileExtension(nameOrExt) || nameOrExt.toLowerCase())
  const entry = catalogEntry(ext)
  if (!entry) {
    const category = fileCategory(ext)
    if (!category) return undefined
    return {
      ext,
      group: { id: category, title: FILE_GROUPS[category].label, blurb: FILE_GROUPS[category].engine, families: [] },
      family: FILE_GROUPS[category].label,
      category,
    }
  }
  return { ext, group: entry.group, family: entry.family.label, category: fileCategory(ext) }
}

/** Formats a source can be turned into right now. */
export function targetsFor(source: string, category = fileCategory(normalizeExtension(source))) {
  return category ? formatsFor(category, source) : []
}

export const CONVERSION_COUNT = FILE_CATEGORIES.reduce(
  (total, category) => total + FILE_GROUPS[category].inputs.reduce(
    (count, source) => count + formatsFor(category, source).length, 0
  ), 0
)
