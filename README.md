# BuiltWhileBroke (BWB)

A hub of lean, local-first web utilities designed for speed, privacy, and zero bloat.

## Products

### 01. All-Type Converter
Convert files in the browser with 6,224 source-to-output combinations across images, video, audio, documents, spreadsheets, data, email, archives, subtitles, and 3D meshes.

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
pnpm test      # 2,836 conversion pairs + 11 SEO contract tests
pnpm build     # typecheck, bundle, then prerender every route
pnpm seo       # regenerate static pages, sitemap and robots from an existing dist
```

## SEO & discoverability

The build is a prerendered static site, not an empty SPA shell. `npm run build`
writes one HTML file per route with its own title, meta description, canonical,
Open Graph tags and JSON-LD, then writes `sitemap.xml`, `robots.txt` and
`llms.txt`.

### Routes

| Route | Page | Indexable |
| --- | --- | --- |
| `/` | Home converter | yes |
| `/converter/` | Index of every live conversion | yes |
| `/converter/<category>/` | Image, video, audio, documents, spreadsheets, data, email, archives, subtitles, 3d | yes |
| `/format/<ext>/` | Everything one format can do | yes |
| `/convert/<source>-to-<target>/` | One converter page per live pair (e.g. `/convert/png-to-jpg/`) | high-demand + common pairs |
| `/about/`, `/privacy/` | Trust pages | yes |
| anything else | 404 page | noindex |

Long-tail pairs still get a page and are linked internally, but carry
`noindex,follow` so thousands of near-duplicate pages do not dilute the index.

### Source of truth

- `src/lib/seo/pages.ts` — route graph, page copy model, format/pair lookups, index tiers
- `src/lib/seo/copy.ts` — per-format notes, pair hints, category copy, FAQs
- `src/lib/seo/meta.ts` — title/description/JSON-LD and head updates on client navigation
- `scripts/prerender.mjs` — static HTML, sitemap, robots, llms.txt
- `tests/seo.test.mjs` — asserts all 6,224 pairs resolve, indexable pages have unique
  titles/descriptions/canonicals, and the sitemap matches the indexable set

Because page generation reads the same engine lists as the converter UI, adding a
new source or output format automatically adds its pages, links and sitemap
entries on the next build.

### Deployment

Set the public origin so canonicals and the sitemap use the real domain:

```bash
SITE_URL=https://your-domain.com pnpm build
```

`VITE_SITE_URL` is the equivalent at runtime for client-only builds. The default
is `https://www.builtwhilebroke.tech`. Serve the `dist/` folder as static files; the
host should fall back to `/404.html` for unknown paths.

The social preview image is `public/og.svg`.
