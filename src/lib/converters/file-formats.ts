export const IMAGE_FORMATS = [
  'png', 'jpeg', 'webp', 'avif', 'gif', 'bmp', 'ico', 'tiff', 'jxl', 'jp2',
  'qoi', 'tga', 'psd', 'psb', 'dds', 'exr', 'hdr', 'ase', 'dcx', 'dpx',
  'farbfeld', 'fits', 'j2k', 'jng', 'miff', 'mng', 'pam', 'pbm', 'pcx', 'pgm',
  'ppm', 'ras', 'sgi', 'wbmp', 'xbm', 'xpm',
] as const
export type RasterFormat = typeof IMAGE_FORMATS[number]
export type ImageOutput = RasterFormat | 'pdf'

export const VIDEO_FORMATS = ['mp4', 'webm', 'mov', 'mkv', 'avi', 'mpeg', 'flv', 'wmv', '3gp'] as const
export const AUDIO_FORMATS = ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'opus', 'aiff'] as const
export const DOCUMENT_INPUTS = ['pdf', 'txt', 'md', 'html', 'rtf', 'docx'] as const
export const DOCUMENT_OUTPUTS = ['pdf', 'txt', 'md', 'html', 'json', 'png', 'jpeg', 'webp'] as const
export const DATA_FORMATS = ['json', 'csv', 'tsv', 'yaml', 'xml', 'env', 'toml', 'ini', 'ndjson', 'sql'] as const
export type MediaOutput = typeof VIDEO_FORMATS[number] | typeof AUDIO_FORMATS[number] | 'gif'
export type FileCategory = 'image' | 'video' | 'audio' | 'document' | 'data'

export const FILE_GROUPS = {
  image: { label: 'Images', inputs: [...IMAGE_FORMATS, 'svg'], outputs: [...IMAGE_FORMATS, 'pdf'] },
  video: { label: 'Video', inputs: VIDEO_FORMATS, outputs: [...VIDEO_FORMATS, ...AUDIO_FORMATS, 'gif'] },
  audio: { label: 'Audio', inputs: AUDIO_FORMATS, outputs: AUDIO_FORMATS },
  document: { label: 'Documents', inputs: DOCUMENT_INPUTS, outputs: DOCUMENT_OUTPUTS },
  data: { label: 'Data', inputs: DATA_FORMATS, outputs: [...DATA_FORMATS, 'md', 'html'] },
} as const

export const FILE_CATEGORIES = Object.keys(FILE_GROUPS) as FileCategory[]
export const ALIASES: Record<string, string> = {
  jpg: 'jpeg', jpe: 'jpeg', tif: 'tiff', aseprite: 'ase', ff: 'farbfeld',
  mpg: 'mpeg', m4v: 'mp4', oga: 'ogg', aif: 'aiff', yml: 'yaml',
  markdown: 'md', htm: 'html', jsonl: 'ndjson',
}

export function normalizeExtension(ext: string) {
  return Object.hasOwn(ALIASES, ext) ? ALIASES[ext] : ext
}

export function fileExtension(name: string) {
  const dot = name.lastIndexOf('.')
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase()
}

export function formatLabel(format: string) {
  return format === 'jpeg' ? 'JPG' : format === 'env' ? '.ENV' : format.toUpperCase()
}

export function formatsFor(category: FileCategory, source: string) {
  const outputs = (FILE_GROUPS[category].outputs as readonly string[]).filter((format) => format !== source)
  if (category === 'document' && source !== 'pdf') {
    return outputs.filter((format) => format !== 'png' && format !== 'jpeg' && format !== 'webp')
  }
  return outputs
}

export function fileCategory(source: string) {
  return FILE_CATEGORIES.find((category) => (FILE_GROUPS[category].inputs as readonly string[]).includes(source))
}

export const CONVERSION_COUNT = FILE_CATEGORIES.reduce(
  (total, category) => total + FILE_GROUPS[category].inputs.reduce(
    (count, source) => count + formatsFor(category, source).length, 0
  ), 0
)
