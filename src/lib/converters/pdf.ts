import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { ImageTargetFormat } from './images'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export async function renderPdfToBlob(
  file: File,
  targetFormat: ImageTargetFormat,
  quality: number,
  maxWidth?: number
): Promise<Blob> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjsLib.getDocument({ data })
  const pdf = await loadingTask.promise

  try {
    const page = await pdf.getPage(1)
    const baseViewport = page.getViewport({ scale: 1 })
    const scale = maxWidth && maxWidth > 0 ? maxWidth / baseViewport.width : 2
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.')
    }

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    await page.render({ canvas, canvasContext: ctx, viewport }).promise

    const mime =
      targetFormat === 'jpeg'
        ? 'image/jpeg'
        : targetFormat === 'webp'
          ? 'image/webp'
          : 'image/png'

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error(`Could not encode PDF page as ${targetFormat.toUpperCase()}.`))
        },
        mime,
        targetFormat === 'png' ? undefined : quality
      )
    })
  } finally {
    await loadingTask.destroy()
  }
}

export async function extractPdfText(file: File): Promise<string[]> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjsLib.getDocument({ data })
  const pdf = await loadingTask.promise

  try {
    const pages: string[] = []
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      pages.push(text)
    }
    return pages
  } finally {
    await loadingTask.destroy()
  }
}
