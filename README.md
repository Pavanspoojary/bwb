# BuiltWhileBroke (BWB)

A hub of lean, local-first web utilities designed for speed, privacy, and zero bloat.

## Products

### 01. All-Type Converter
Client-side multi-format converter running entirely in the browser with zero file uploads:

- **Images**: Batch convert PNG, JPEG, WebP, SVG, GIF, and BMP to WebP, PNG, or JPEG with quality control and optional max-width resizing.
- **Data & Code**: Bidirectional conversion across JSON, YAML, CSV, TSV, XML, and `.ENV` with format swapping, pretty/minified JSON, and file export.
- **Text & Hash**: Base64, URL, Hex, JWT decoding, Markdown-to-HTML, HTML-to-Text, Web Crypto SHA-256/SHA-512 digests, and case transforms.
- **Color**: HEX, RGB, HSL, and OKLCH conversion with live swatch preview and WCAG contrast ratios.
- **Units & Time**: Data size (SI and IEC), length, temperature, duration, and Unix/ISO 8601 timestamp conversion.

## Stack

- React 19 + TypeScript (strict)
- Vite 8 + Tailwind CSS v4
- Stageshow interactive product stage (`src/kit/`)

## Development

```bash
pnpm install
pnpm dev
```

## Build & Typecheck

```bash
pnpm typecheck
pnpm build
```
