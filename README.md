# BuiltWhileBroke (BWB)

A hub of lean, local-first web utilities designed for speed, privacy, and zero bloat.

## Products

### 01. All-Type Converter
Convert files in the browser with 1,563 source-to-output combinations across images, video, audio, and structured data.

- **Files**: Drop a batch, choose a compatible output per file, and download completed conversions. Single-image outputs use the first frame of animated or multi-page images. The image and media engines load on demand.
- **Data & Code**: Convert JSON, basic YAML, CSV, TSV, XML, and `.ENV` from files or pasted text.
- **Text & Hash**: Base64, URL, Hex, JWT decoding, Markdown-to-HTML, HTML-to-Text, Web Crypto SHA-256/SHA-512 digests, and case transforms.
- **Color**: HEX, RGB, HSL, and OKLCH conversion with live swatch preview and WCAG contrast ratios.
- **Units & Time**: Data size (SI and IEC), length, temperature, duration, and Unix/ISO 8601 timestamp conversion.

## Stack

- React 19 + TypeScript (strict)
- Vite 8 + Tailwind CSS v4
- ImageMagick and FFmpeg WebAssembly engines

## Development

```bash
pnpm install
pnpm dev
```

## Build & Typecheck

```bash
pnpm typecheck
pnpm build
node --test tests/raster.test.mjs # Node 22.18+
```
