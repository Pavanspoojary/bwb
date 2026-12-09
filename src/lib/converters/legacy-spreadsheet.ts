import type { Sheet } from './spreadsheet.ts'

export const LEGACY_OUTPUTS = {
  xls: 'application/vnd.ms-excel',
  xlsb: 'application/vnd.ms-excel.sheet.binary.macroEnabled.12',
  slk: 'application/octet-stream',
  dif: 'application/octet-stream',
  dbf: 'application/x-dbf',
  fods: 'application/vnd.oasis.opendocument.spreadsheet-flat-xml',
} as const

export async function readLegacySpreadsheet(buffer: ArrayBuffer): Promise<Sheet[]> {
  const { read, utils } = await import('xlsx')
  const workbook = read(buffer, { type: 'array', dense: true })
  let cells = 0
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name]
    if (!sheet?.['!ref']) return { name, rows: [] }
    const { s, e } = utils.decode_range(sheet['!ref'])
    cells += (e.r - s.r + 1) * (e.c - s.c + 1)
    if (!Number.isSafeInteger(cells) || cells > 2_000_000) {
      throw new Error('This workbook has too many cells to convert in the browser.')
    }
    return {
      name,
      rows: utils.sheet_to_json<Sheet['rows'][number]>(sheet, { header: 1, defval: null, raw: true }),
    }
  })
}

export async function writeLegacySpreadsheet(sheets: Sheet[], target: keyof typeof LEGACY_OUTPUTS) {
  const { utils, write } = await import('xlsx')
  const workbook = utils.book_new()
  const selected = target === 'slk' || target === 'dif' || target === 'dbf' ? sheets.slice(0, 1) : sheets
  for (const sheet of selected) {
    // These formats share Excel's worksheet name restrictions.
    const name = sheet.name.replace(/[\[\]*?:/\\]/g, '_').slice(0, 31).replace(/^'+|'+$/g, '') || 'Sheet'
    utils.book_append_sheet(workbook, utils.aoa_to_sheet(sheet.rows), name, true)
  }
  const output: ArrayBuffer = write(workbook, { type: 'array', bookType: target })
  return new Blob([output], { type: LEGACY_OUTPUTS[target] })
}
