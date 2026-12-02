# BuiltWhileBroke (BWB)

A hub of lean, local-first web utilities designed for speed, privacy, and zero bloat.

## Products

### 01. All-Type Converter
Convert files in the browser with 6,200+ source-to-output combinations across images, video, audio, documents, spreadsheets, data, email, archives, subtitles, and 3D meshes.

- **Files**: Drop a batch, choose a compatible output per file, and download completed conversions. Single-image outputs use the first frame of animated or multi-page images. The image and media engines load on demand.
- **Video & audio**: MP4, MOV, M4V, MKV, WebM, MPEG-TS, MP3, WAV, M4A, AAC, FLAC, OGG, and MKA input to MP4, MOV, M4V, MKV, WebM, M4A, AAC, OGG, WAV, FLAC, or MP3. Conversion uses WebCodecs, so the browser only offers outputs it can actually encode; MP3 and FLAC output require a source that already uses that codec.
- **Documents**: PDF, DOCX, ODT, EPUB, FB2, PPTX, ODP, RTF, Markdown, HTML, and text to TXT, Markdown, HTML, JSON, PDF, or the first page as PNG/JPEG/WebP.
- **Spreadsheets**: XLSX, XLSM, XLTX, ODS, OTS, and FODS to CSV, TSV, JSON, Markdown, HTML, XML, XLSX, or ODS.
- **Email & calendars**: EML, EMLX, MBOX, MBX, vCard, and iCalendar to TXT, JSON, Markdown, or HTML.
- **Data & Code**: Convert JSON, JSON5, JSONC, basic YAML, CSV, TSV, XML, INI, TOML, Properties, `.ENV`, NDJSON, and SQL from files or pasted text.
- **3D**: OBJ, STL, PLY, glTF, and GLB interchange.
- **Text & Hash**: Base64, URL, Hex, JWT decoding, Markdown-to-HTML, HTML-to-Text, Web Crypto SHA-256/SHA-512 digests, and case transforms.
- **Color**: HEX, RGB, HSL, and OKLCH conversion with live swatch preview and WCAG contrast ratios.
- **Units & Time**: Data size (SI and IEC), length, temperature, duration, and Unix/ISO 8601 timestamp conversion.

## Stack

- React 19 + TypeScript (strict)
- Vite 8 + Tailwind CSS v4
- ImageMagick and WebCodecs media engines

## Development

```bash
pnpm install
pnpm dev
```

## Build & Typecheck

```bash
pnpm typecheck
pnpm test
pnpm build
```
