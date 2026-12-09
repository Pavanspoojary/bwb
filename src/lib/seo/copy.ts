import { formatLabel, type FileCategory } from '../converters/file-formats.ts'

/**
 * Human copy for every indexable page.
 *
 * Titles and descriptions are assembled here so the client and the static
 * prerender always agree. Each sentence names the source and target formats,
 * which keeps thousands of long-tail pages meaningfully distinct rather than
 * one template with the format swapped in.
 */

/** One useful line about a format, shown on its own page and pair pages. */
export const FORMAT_NOTES: Record<string, string> = {
  // Images
  png: 'PNG is a lossless raster format with an alpha channel, which makes it ideal for screenshots, logos and UI assets.',
  jpeg: 'JPG (JPEG) is a lossy photo format with near-universal support; it trades detail for small files and has no transparency.',
  webp: 'WebP is Google’s image format with lossy and lossless modes, transparency and smaller files than JPG at similar quality.',
  avif: 'AVIF stores images with the AV1 codec: very small files and wide dynamic range, with slower encoding in older browsers.',
  gif: 'GIF supports 256 colours and simple animation, so it is best for short loops and legacy compatibility rather than photos.',
  bmp: 'BMP is an uncompressed bitmap from Windows applications; it is lossless but very large.',
  tiff: 'TIFF is a lossless container used by scanners, print work and photography archives, often with 16-bit channels.',
  heic: 'HEIC is the HEIF image container Apple uses for iPhone photos; it is much smaller than JPG at the same quality.',
  heif: 'HEIF is a container for modern codecs such as HEVC, used by phones and cameras for compact high-quality photos.',
  svg: 'SVG is vector markup, so it scales without pixels; a browser rasterises it when you export to PNG, JPG or WebP.',
  ico: 'ICO holds one or more small bitmaps for Windows icons and favicons.',
  psd: 'PSD is Adobe Photoshop’s layered document; the flattened composite is what a browser can export.',
  cr2: 'CR2 is Canon’s RAW format, holding sensor data that must be demosaiced before it becomes a viewable image.',
  cr3: 'CR3 is Canon’s newer RAW container, based on ISO BMFF like HEIF.',
  nef: 'NEF is Nikon’s RAW format with 12- or 14-bit sensor data.',
  arw: 'ARW is Sony’s RAW format, storing one uncompressed or compressed sensor frame.',
  dng: 'DNG is Adobe’s open RAW container, used by Leica, Pentax, phones and many cinema cameras.',
  jxl: 'JPEG XL is a modern still-image format with lossless recompression of existing JPEGs and better density than AVIF.',
  jp2: 'JP2 is the JPEG 2000 container, common in archival, medical and cinema workflows.',
  exr: 'OpenEXR is a high-dynamic-range format used in VFX and 3D rendering.',
  hdr: 'HDR (Radiance) stores wide dynamic range radiance for lighting and environment maps.',
  dds: 'DDS stores GPU-compressed textures for games and real-time engines.',
  tga: 'TGA is a simple raster format still used by game and video tools.',
  xcf: 'XCF is GIMP’s layered project file; only the flattened image is exportable.',
  pdf: 'PDF is a fixed-layout page format that preserves text, vectors and embedded images.',

  // Video
  mp4: 'MP4 is the most widely supported video container, using H.264 or H.265 video with AAC audio.',
  mov: 'MOV is Apple’s QuickTime container, used by cameras and the editing pipeline.',
  mkv: 'Matroska (MKV) is a flexible container that can hold almost any codec, audio track or subtitle.',
  webm: 'WebM is an open container for VP8, VP9 or AV1 video and Opus audio, built for the web.',
  m4v: 'M4V is an MP4 variant used by Apple devices and the iTunes store.',
  avi: 'AVI is a legacy Microsoft container from the 1990s; most modern players still read it.',
  mpeg: 'MPEG-1 and MPEG-2 program streams come from DVDs, broadcast and older camcorders.',
  ts: 'MPEG transport stream (TS) is the broadcast container used by DVB, ATSC and HLS segments.',

  // Audio
  mp3: 'MP3 is the most compatible lossy audio format, supported by virtually every device.',
  wav: 'WAV is uncompressed PCM audio: perfect for editing, large for sharing.',
  m4a: 'M4A is an MP4 audio container, usually AAC, used by Apple Music and podcast apps.',
  aac: 'AAC is the codec inside M4A and many streams, offering better quality than MP3 at the same bitrate.',
  flac: 'FLAC is lossless compression, so the audio stays bit-identical at roughly half the size of WAV.',
  ogg: 'OGG usually means Vorbis or Opus audio in an Ogg container, popular for open-source and web playback.',
  opus: 'Opus is the modern low-latency codec used by WebRTC and YouTube, excellent at low bitrates.',
  mka: 'MKA is a Matroska container holding audio only.',
  m4b: 'M4B is an audiobook container with chapter markers, built on MP4.',

  // Documents
  docx: 'DOCX is the WordprocessingML package used by Microsoft Word and most office suites.',
  doc: 'DOC is the legacy binary Microsoft Word format from before Office 2007.',
  odt: 'ODT is the OpenDocument text format used by LibreOffice and OpenOffice.',
  rtf: 'RTF is a plain-text markup for styled documents that nearly every word processor reads.',
  txt: 'TXT is plain text with no formatting, which makes it the safest archival target.',
  md: 'Markdown is lightweight plain-text markup for documentation, READMEs and notes.',
  html: 'HTML is the web’s document format, mixing text, links and structure.',
  epub: 'EPUB is a ZIP of XHTML chapters plus metadata, the standard open e-book format.',
  fb2: 'FB2 is an XML e-book format popular in Russia and Eastern Europe.',
  pptx: 'PPTX is the PresentationML package used by PowerPoint; its text and speaker notes are readable.',
  odp: 'ODP is the OpenDocument presentation format from LibreOffice.',
  pages: 'PAGES is Apple Pages’ document package; this tool extracts the readable text.',
  hwp: 'HWP is the Korean word-processor format from Hancom Office.',

  // Spreadsheets
  xlsx: 'XLSX is the Excel workbook package: shared strings, styles and one sheet per worksheet.',
  xlsm: 'XLSM is an XLSX workbook that can carry macros; the sheet data is the same.',
  xls: 'XLS is the legacy binary Excel format from Excel 97–2003.',
  ods: 'ODS is the OpenDocument spreadsheet format used by LibreOffice and Google Sheets exports.',
  csv: 'CSV is plain comma-separated text: the most portable table format there is.',
  tsv: 'TSV is tab-separated text, which avoids quoting problems when cells contain commas.',
  fods: 'FODS is the single-file (flat XML) form of an OpenDocument spreadsheet.',

  // Data
  json: 'JSON is the default structured-data format for APIs and configuration.',
  json5: 'JSON5 allows comments, trailing commas and unquoted keys while staying close to JSON.',
  jsonc: 'JSONC is JSON with comments, as used by VS Code settings and TypeScript configs.',
  yaml: 'YAML is indentation-based configuration, common in CI pipelines and Kubernetes manifests.',
  xml: 'XML is a strict markup format used by feeds, documents and enterprise APIs.',
  toml: 'TOML is a readable configuration format used by Cargo, Python packaging and Hugo.',
  ini: 'INI groups key–value pairs into sections.',
  env: 'ENV files hold environment variables as KEY=value lines.',
  properties: 'Properties files are Java’s key–value configuration format.',
  ndjson: 'NDJSON puts one JSON value per line, which streams well and diffs cleanly.',
  sql: 'SQL dumps recreate tables with statements; this tool reads INSERT rows into a table.',
  sqlite: 'SQLite is an embedded relational database stored in a single file.',

  // Email
  eml: 'EML is an RFC 822 message file with headers, body and optionally attachments.',
  emlx: 'EMLX is Apple Mail’s message file: a byte count, then the MIME message.',
  mbox: 'MBOX concatenates many messages into one mailbox file, separated by "From " lines.',
  mbx: 'MBX is a mailbox store used by older mail clients.',
  vcf: 'VCF (vCard) stores contacts with names, phone numbers and addresses.',
  vcard: 'vCard is the address-book interchange format used by phones and mail apps.',
  ics: 'ICS (iCalendar) carries events, calendars and reminders.',
  ical: 'iCalendar is the standard calendar interchange format used by Google, Apple and Outlook.',
  ifb: 'IFB is a free/busy calendar file that publishes availability windows.',

  // Archives
  zip: 'ZIP is the universal archive format, supported natively by every desktop OS.',
  jar: 'JAR is a ZIP with Java metadata and a manifest.',
  apk: 'APK is an Android application package, a ZIP with a manifest and compiled resources.',
  ipa: 'IPA is an iOS application package built on ZIP.',
  gz: 'GZIP compresses a single file or stream and keeps the original name separately.',
  gzip: 'GZIP compresses a single file or stream and keeps the original name separately.',
  tgz: 'TGZ is a gzipped TAR archive, the standard source-code release format.',
  tar: 'TAR bundles files without compression, preserving permissions and paths.',
  cbz: 'CBZ is a ZIP of comic page images, read by every comic viewer.',
  whl: 'WHL is a Python wheel: a ZIP with metadata and importable packages.',
  nupkg: 'NUPKG is a NuGet package: a ZIP with a manifest and libraries.',
  vsix: 'VSIX is a ZIP that packages a Visual Studio Code extension.',

  // Subtitles
  srt: 'SRT is the most widely supported subtitle format: numbered cues with timestamps.',
  vtt: 'WebVTT is the HTML5 subtitle format for <track> captions.',
  ass: 'ASS (Advanced SubStation Alpha) carries styling, positioning and karaoke effects.',
  ssa: 'SSA is the earlier SubStation Alpha format that ASS extends.',
  sbv: 'SBV is the caption format exported by YouTube Studio.',
  sub: 'SUB has several variants; the MicroDVD form stores frame numbers instead of timestamps.',
  lrc: 'LRC pairs timestamps with lyric lines and supports karaoke-style word timing.',
  ttml: 'TTML is the XML caption format behind broadcast and streaming standards.',
  dfxp: 'DFXP is the older Distribution Format Exchange Profile of TTML.',
  smi: 'SAMI (SMI) is Microsoft’s caption format with HTML-like styling.',
  sami: 'SAMI is Microsoft’s caption format with HTML-like styling.',

  // 3D
  obj: 'OBJ is a plain-text mesh format with vertices, faces and a companion MTL material file.',
  stl: 'STL stores triangle soup for 3D printing, with no colour or hierarchy.',
  ply: 'PLY is a flexible polygon format used by scanners and research tools.',
  gltf: 'glTF is the JSON scene format for real-time 3D, often paired with binary buffers.',
  glb: 'GLB packs a glTF scene and its buffers into one binary file.',
}

/** Pair-specific advice that makes the copy genuinely more useful. */
export const PAIR_HINTS: Record<string, string> = {
  'png>jpeg': 'Because JPG has no alpha channel, transparent PNG pixels are flattened before encoding. Pick a quality of 85–92% for photos; use PNG → WebP when you need to keep transparency.',
  'jpeg>png': 'Converting JPG to PNG does not restore detail JPG already discarded — it only stops further loss. PNG files are usually several times larger.',
  'png>webp': 'WebP keeps the alpha channel at a much lower file size than PNG, which makes it the best swap for web illustrations and screenshots.',
  'jpeg>webp': 'WebP usually saves 25–35% against JPG at matching visual quality, and browsers have supported it everywhere since 2020.',
  'webp>png': 'PNG is the safer archive of the two: lossless, universally editable, and still transparent.',
  'webp>jpeg': 'JPG is the more compatible format for print shops and older software, but it drops WebP’s transparency.',
  'heic>jpeg': 'HEIC conversions from iPhones keep the full resolution; JPG is the format clients, printers and older Windows apps expect.',
  'heic>png': 'PNG keeps transparency but produces a much larger file than JPG for the same phone photo.',
  'svg>png': 'The SVG is rasterised at its intrinsic size. To export at a specific width, set Max width before converting.',
  'svg>jpeg': 'JPG cannot hold SVG transparency, so the background is flattened. PNG or WebP are better if the artwork has cut-outs.',
  'gif>mp4': 'A GIF turned into MP4 is typically 5–20× smaller, but MP4 is a video output and needs a video source.',
  'tiff>jpeg': 'TIFF is often 16-bit; the JPG export is 8-bit, so scan and print workflows should keep the TIFF original.',
  'psd>png': 'Only the flattened composite of the PSD is exported — layer masks and adjustment layers are already applied.',
  'cr2>jpeg': 'RAW files are demosaiced with ImageMagick’s defaults; use the quality slider to control the JPEG output.',
  'nef>jpeg': 'Nikon RAW is demosaiced to 8 bits per channel for JPEG; for maximum latitude keep a TIFF or DNG copy.',
  'arw>jpeg': 'Sony RAW is decoded at full sensor resolution before the JPEG encode.',
  'dng>jpeg': 'DNG is the most portable RAW container, so it converts cleanly on any device.',
  'png>ico': 'ICO holds multiple sizes; this export writes the image at its current size and is best for favicons made at 16–256 px.',
  'png>pdf': 'The image is embedded at full resolution on a single PDF page, with no recompression.',
  'jpeg>pdf': 'Photos become a full-page PDF without re-encoding, so the JPG quality you already have is preserved.',
  'pdf>png': 'PDF.js renders the first page to PNG at screen resolution. Use Max width for a larger export.',
  'pdf>jpeg': 'The first PDF page is rasterised to JPG with the quality slider applied.',
  'docx>txt': 'Word text is extracted in reading order; tables come out row by row and images are skipped.',
  'docx>md': 'Headings, lists and bold/italic runs become Markdown; complex layouts such as text boxes are flattened.',
  'docx>pdf': 'The PDF is rebuilt from the document’s text and structure, so it is a clean reading copy rather than a layout replica.',
  'epub>md': 'Each EPUB chapter becomes Markdown, in spine order, with basic emphasis preserved.',
  'epub>txt': 'EPUB text is extracted chapter by chapter, giving a clean reading copy without markup.',
  'md>html': 'Markdown headings, lists, links and code blocks are turned into semantic HTML.',
  'html>md': 'Scripts and styles are stripped, then headings, links and emphasis become Markdown.',
  'html>txt': 'The visible text is extracted with block-level line breaks; navigation and scripts are removed.',
  'mov>mp4': 'H.264 video is copied into the MP4 container when possible, which avoids a quality-losing re-encode.',
  'mp4>mp3': 'The audio track is extracted from the MP4 and encoded to MP3; the video track is discarded.',
  'mp4>wav': 'WAV keeps the audio uncompressed, which is the right starting point for editing or transcription.',
  'mp4>mov': 'MOV and MP4 share the same tracks, so this is a container swap rather than a re-encode.',
  'mp4>webm': 'WebM output uses the browser’s VP9 or AV1 encoder, which can take longer than H.264.',
  'mkv>mp4': 'MKV often holds codecs MP4 cannot carry; when the codec is incompatible the browser re-encodes.',
  'webm>mp4': 'VP8/VP9 video is re-encoded to H.264 for maximum device and social-platform compatibility.',
  'ts>mp4': 'Transport streams from broadcast or HLS are rewrapped into MP4 with H.264 video where possible.',
  'wav>mp3': 'A lossless WAV is the ideal input for MP3: choose a quality of 80% or more to keep detail.',
  'flac>mp3': 'FLAC is bit-perfect, so the MP3 you get is limited only by the bitrate you choose.',
  'm4a>mp3': 'AAC inside M4A is decoded and re-encoded to MP3 for players that do not read M4A.',
  'mp3>wav': 'Decoding MP3 to WAV does not add quality back, but it gives editing tools a stable uncompressed source.',
  'xlsx>csv': 'The first worksheet is exported; each sheet becomes a table when you choose JSON instead.',
  'xlsx>json': 'Every sheet becomes a JSON array of row objects, with header cells used as keys.',
  'csv>json': 'The header row becomes object keys and numbers or booleans are inferred automatically.',
  'csv>xlsx': 'A single worksheet is written with inline strings, so the Excel file opens without a shared-string table.',
  'json>csv': 'An array of objects becomes a table with the union of keys as columns; nested values are serialised as JSON.',
  'json>yaml': 'Key order is preserved and indentation is generated for you.',
  'yaml>json': 'YAML anchors and comments are resolved away, leaving plain JSON.',
  'json>xml': 'Arrays become repeated child elements and keys become tags, with a <data> root by default.',
  'xml>json': 'Elements become objects, repeated tags become arrays and text values are typed when possible.',
  'env>json': 'KEY=value pairs become string properties; blank lines and # comments are ignored.',
  'eml>pdf': 'The message is rebuilt as a readable document, with headers first and the body below.',
  'eml>json': 'Headers, body and attachments metadata are serialised into one JSON object per message.',
  'mbox>json': 'Every message in the mailbox is parsed into an array entry, so a whole archive becomes one JSON file.',
  'vcf>json': 'Each vCard becomes a contact object with name, phone, email and address fields.',
  'ics>json': 'Each VEVENT becomes an object with summary, start, end and location.',
  'zip>tar': 'Files are unpacked and repacked as a TAR archive; entry names and sizes are preserved.',
  'tar>zip': 'TAR entries are repacked into ZIP with the original names and contents.',
  'gz>zip': 'A single gzip payload is wrapped into a one-entry ZIP archive.',
  'zip>txt': 'The output is a readable listing of every entry and its uncompressed size.',
  'srt>vtt': 'Cue text and millisecond timing are preserved; the required WEBVTT header is added.',
  'vtt>srt': 'WebVTT cues become SRT with comma decimal separators; styling blocks are dropped.',
  'ass>srt': 'Dialogue lines are kept and styling codes are stripped so players show clean text.',
  'obj>stl': 'Only triangles are written to STL, so vertex colours and material references are dropped.',
  'obj>glb': 'Geometry and normals are packed into one binary glTF file that loads directly in the browser.',
  'stl>obj': 'Triangle soup becomes an OBJ with shared vertices, which is easier to edit.',
  'glb>obj': 'The glTF scene is flattened to a single OBJ mesh, with node transforms applied.',
  'gltf>glb': 'JSON glTF plus its buffers are packed into one self-contained GLB.',
}

/** One short, complete sentence used in meta descriptions. */
export const SHORT_SUMMARY: Record<FileCategory, string> = {
  image: 'Full resolution with an adjustable quality slider, and the file never leaves your device.',
  video: 'Hardware-accelerated in your browser, with no upload and no queue.',
  audio: 'Encoded on your own device — no upload, no account, no queue.',
  document: 'Text and structure preserved, converted locally with no upload.',
  spreadsheet: 'Cell values and sheet names preserved, converted on your device.',
  data: 'Parsed and re-serialised locally, never sent to a server.',
  email: 'Mail and calendar data parsed on your device — nothing is uploaded.',
  archive: 'Unpacked and repacked in the browser, with no upload.',
  subtitle: 'Cue text and timing preserved, converted locally with no upload.',
  mesh: 'Geometry preserved and converted on your device, with no upload.',
}

/** Canonical default output per category, used for "convert this format" links. */
export const CATEGORY_COPY: Record<FileCategory, {
  label: string
  plural: string
  engine: string
  limitMb: number
  blurb: string
  benefits: string[]
  notes: string[]
}> = {
  image: {
    label: 'Image',
    plural: 'images',
    engine: 'ImageMagick compiled to WebAssembly',
    limitMb: 100,
    blurb: 'Convert between 48 writable image formats in the browser, including HEIC, RAW, PSD and SVG inputs.',
    benefits: [
      'Keeps transparency when the target format supports it',
      'Converts a whole batch in one drop, each file to its own output',
      'Exports at full resolution with an adjustable quality slider',
      'Reads camera RAW, HEIC, PSD, SVG and 100+ source formats',
    ],
    notes: [
      'Animated and multi-page images are exported from their first frame',
      'Layered files such as PSD and XCF export their flattened composite',
    ],
  },
  video: {
    label: 'Video',
    plural: 'videos',
    engine: 'WebCodecs and FFmpeg WebAssembly',
    limitMb: 300,
    blurb: 'Convert MP4, MOV, MKV, WebM and legacy formats such as AVI, FLV and WMV on your device.',
    benefits: [
      'Uses native browser codecs when available',
      'Offers only outputs this browser can actually produce',
      'Extracts the audio track to MP3, WAV, M4A, OGG or FLAC',
      'Handles MPEG-TS, MTS and M2TS camera and broadcast files',
    ],
    notes: [
      'Software encoding covers additional codecs and can take longer',
      'Native conversions accept up to 300 MB. Software conversions accept up to 128 MB.',
    ],
  },
  audio: {
    label: 'Audio',
    plural: 'audio files',
    engine: 'WebCodecs and FFmpeg WebAssembly',
    limitMb: 300,
    blurb: 'Convert MP3, WAV, M4A, AAC, FLAC, OGG, Opus and MKA without sending your recordings anywhere.',
    benefits: [
      'MP3, WAV, M4A, AAC, OGG and FLAC outputs',
      'Keeps sample rate and channel layout wherever the codec allows',
      'Audio-only extraction from video containers',
      'No upload means podcasts and voice notes stay private',
    ],
    notes: [
      'FLAC preserves decoded audio samples. It cannot recover detail lost to earlier compression.',
      'Encoding speed follows your device rather than a server queue',
    ],
  },
  document: {
    label: 'Document',
    plural: 'documents',
    engine: 'PDF.js and local document parsers',
    limitMb: 100,
    blurb: 'Export text from PDFs, Word documents, e-books and slides to DOCX, ODT, EPUB, RTF, HTML or Markdown.',
    benefits: [
      'PDF text extraction with page order preserved',
      'Word and OpenDocument headings, lists and tables kept readable',
      'EPUB chapters converted in spine order',
      'PDF pages rendered to PNG, JPG or WebP',
    ],
    notes: [
      'Rebuilt documents and e-books preserve text and use a fresh layout',
      'Image outputs render the first page only',
    ],
  },
  spreadsheet: {
    label: 'Spreadsheet',
    plural: 'spreadsheets',
    engine: 'local XLSX and ODS parsers with SheetJS for legacy formats',
    limitMb: 100,
    blurb: 'Convert Excel, Apple Numbers and OpenDocument sheets to XLSX, XLS, XLSB, ODS, CSV, JSON and more.',
    benefits: [
      'Reads shared strings, inline strings and cell types from XLSX',
      'Multi-sheet exports preserve tabular values and sheet names',
      'Writes clean CSV that quotes commas and newlines correctly',
      'Exports JSON as an array of row objects per sheet',
    ],
    notes: [
      'Conversions export stored values. CSV, TSV, SYLK, DIF and DBF use the first sheet.',
      'Very large workbooks are still limited to the 100 MB device budget',
    ],
  },
  data: {
    label: 'Data',
    plural: 'data files',
    engine: 'local parsers and serialisers',
    limitMb: 10,
    blurb: 'Convert JSON, YAML, CSV, XML, TOML, INI, NDJSON, SQL and .ENV files, or paste text straight in.',
    benefits: [
      'Pretty-printed JSON, YAML and XML output',
      'CSV headers become JSON keys automatically',
      'SQL INSERT dumps become tables and then any other format',
      'Everything runs in the page — no request leaves the device',
    ],
    notes: [
      'The text limit is 10 MB, which covers typical config and export files',
      'Nested values are serialised as JSON when a flat format needs a cell',
    ],
  },
  email: {
    label: 'Email',
    plural: 'email and calendar files',
    engine: 'local MIME, vCard and iCalendar parsers',
    limitMb: 100,
    blurb: 'Read EML, EMLX, MBOX, MBX, vCard and iCalendar files and export them as text, JSON, Markdown or HTML.',
    benefits: [
      'Message headers and bodies parsed without a mail server',
      'Whole MBOX archives become one JSON array',
      'Contacts and events become structured objects',
      'Attachment metadata is listed, never uploaded',
    ],
    notes: [
      'Proprietary stores such as PST and OST stay catalogued, not convertible',
      'HTML bodies are preserved in the HTML output',
    ],
  },
  archive: {
    label: 'Archive',
    plural: 'archives',
    engine: 'native archive codecs and libarchive WebAssembly',
    limitMb: 300,
    blurb: 'Repack ZIP, RAR, 7Z, CAB, ISO, TAR and other archives, or export a file listing.',
    benefits: [
      'Reads ZIP-based packages such as APK, JAR, IPA, WHL, CBZ and VSIX',
      'Repacks between ZIP, TAR, TGZ and GZIP',
      'Shows every entry name and uncompressed size',
      'Nothing is extracted to a server',
    ],
    notes: [
      'RAR and 7Z are read-only. Repack their files to ZIP, TAR, TGZ or GZIP.',
      'Archives nested inside archives are converted one level at a time',
    ],
  },
  subtitle: {
    label: 'Subtitle',
    plural: 'subtitle files',
    engine: 'local caption parsers',
    limitMb: 10,
    blurb: 'Convert SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML and SAMI while keeping cue timing intact.',
    benefits: [
      'Millisecond timing preserved across formats',
      'WebVTT header added automatically for HTML5 players',
      'ASS and SSA styling codes stripped for clean SRT text',
      'Plain-text transcripts available as TXT',
    ],
    notes: [
      'Styling and positioning are not carried into formats that cannot express them',
      'Very large caption files are still limited to 10 MB',
    ],
  },
  mesh: {
    label: '3D model',
    plural: '3D models',
    engine: 'local mesh parsers',
    limitMb: 200,
    blurb: 'Interchange OBJ, STL, PLY, glTF and GLB meshes without an upload or a desktop slicer.',
    benefits: [
      'GLB packs a glTF scene into one binary file',
      'STL export for 3D printing',
      'OBJ and PLY stay human-readable for editing',
      'Vertex data is preserved at full precision',
    ],
    notes: [
      'Materials and animation are flattened to geometry',
      'Meshes are limited to 200 MB per file',
    ],
  },
}

const LOSSY = new Set(['jpeg', 'webp', 'avif', 'jxl', 'bpg', 'heic', 'jp2', 'j2k', 'j2c', 'jpc', 'wdp', 'jxr'])

export function pairKey(source: string, target: string) {
  return `${source}>${target}`
}

export function pairHint(source: string, target: string) {
  return PAIR_HINTS[pairKey(source, target)]
}

/** The "will I lose quality?" answer, specialised per pair. */
export function pairQuality(source: string, target: string, category: FileCategory) {
  const S = formatLabel(source)
  const T = formatLabel(target)
  const hint = pairHint(source, target)
  if (hint) return hint

  if (category === 'image') {
    if (target === 'pdf') return `${S} is embedded into the PDF at full resolution, without a second lossy encode.`
    if (LOSSY.has(target) && LOSSY.has(source)) return `${T} is a lossy format and ${S} has already been compressed once, so expect the small generation loss every re-encode brings. The quality slider controls it.`
    if (LOSSY.has(target)) return `${T} is a lossy target: the quality slider decides how much detail to keep, and any transparency in ${S} is flattened.`
    if (LOSSY.has(source)) return `${T} is lossless, so nothing else is thrown away — but detail ${S} already lost cannot be restored.`
    return `${T} is a lossless target, so the pixels are reproduced exactly. The file may be larger than the ${S} original.`
  }
  if (category === 'video' || category === 'audio') {
    if (source === target) return `${S} is copied without re-encoding when the browser supports the codec.`
    return `${S} is converted to ${T} on your device with WebCodecs or FFmpeg WebAssembly. Keep the quality slider high for archive copies and lower for small shares.`
  }
  if (category === 'document') {
    if (target === 'png' || target === 'jpeg' || target === 'webp') return `The first page is rasterised from the PDF at your chosen width, so text becomes pixels in ${T}.`
    if (target === 'pdf') return `The ${T} is rebuilt from the ${S} content. Layout is clean and reflowable rather than a byte-identical copy.`
    return `Text, headings and lists are preserved in ${T}; decorative layout and embedded objects are dropped.`
  }
  if (category === 'spreadsheet') return `Cell values, types and sheet names survive the move to ${T}; formulas arrive as the values Excel stored.`
  if (category === 'data') return `The ${S} structure is parsed and re-serialised as ${T}. Types are inferred where the target format supports them.`
  if (category === 'email') return `Headers, message bodies and contact or event fields are kept. Formatting is reduced to what ${T} can express.`
  if (category === 'archive') return `Entry names and file contents are preserved while the container changes to ${T}.`
  if (category === 'subtitle') return `Cue text and timing are preserved in ${T}; styling that ${T} cannot express is dropped.`
  return `Geometry is preserved when ${S} becomes ${T}; materials and animation may be flattened.`
}
