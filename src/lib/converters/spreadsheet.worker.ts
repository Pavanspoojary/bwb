import { readLegacySpreadsheet, writeLegacySpreadsheet } from './legacy-spreadsheet'
import type { Sheet } from './spreadsheet'

type Request = { buffer: ArrayBuffer } | { sheets: Sheet[]; target: Parameters<typeof writeLegacySpreadsheet>[1] }

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    const output = 'buffer' in data
      ? await readLegacySpreadsheet(data.buffer)
      : await writeLegacySpreadsheet(data.sheets, data.target)
    self.postMessage({ output })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Spreadsheet conversion failed.' })
  }
}
