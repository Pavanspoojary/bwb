import { readZip, writeZip, type ZipEntry } from './zip.ts'

import { isWorkbookOutput, LEGACY_SPREADSHEETS, type LEGACY_WORKBOOK_OUTPUTS, type SPREADSHEET_INPUTS, type SPREADSHEET_OUTPUTS, type WorkbookOutput } from './file-formats.ts'

export type SpreadsheetInput = typeof SPREADSHEET_INPUTS[number]
export type SpreadsheetOutput = typeof SPREADSHEET_OUTPUTS[number]
type LegacyOutput = typeof LEGACY_WORKBOOK_OUTPUTS[number]
type LegacyTask = { buffer: ArrayBuffer } | { sheets: Sheet[]; target: LegacyOutput }

async function legacyWorkbook(task: { buffer: ArrayBuffer }): Promise<Sheet[]>
async function legacyWorkbook(task: { sheets: Sheet[]; target: LegacyOutput }): Promise<Blob>
async function legacyWorkbook(task: LegacyTask) {
  if (typeof Worker === 'undefined') {
    const { readLegacySpreadsheet, writeLegacySpreadsheet } = await import('./legacy-spreadsheet.ts')
    return 'buffer' in task ? readLegacySpreadsheet(task.buffer) : writeLegacySpreadsheet(task.sheets, task.target)
  }
  const worker = new Worker(new URL('./spreadsheet.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<Sheet[] | Blob>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Spreadsheet conversion timed out.')), 30_000)
      worker.onerror = () => {
        clearTimeout(timeout)
        reject(new Error('The spreadsheet engine could not load.'))
      }
      worker.onmessage = ({ data }: MessageEvent<{ output?: Sheet[] | Blob; error?: string }>) => {
        clearTimeout(timeout)
        if (data.output) resolve(data.output)
        else reject(new Error(data.error || 'Spreadsheet conversion failed.'))
      }
      worker.postMessage(task, 'buffer' in task ? [task.buffer] : [])
    })
  } finally {
    worker.terminate()
  }
}

export interface Sheet {
  name: string
  rows: (string | number | boolean | null)[][]
}

const decoder = new TextDecoder()
const encoder = new TextEncoder()

function xml(text: string) {
  return new DOMParser().parseFromString(text, 'application/xml')
}

function localName(element: Element) {
  const name = element.localName || element.tagName
  return name.split(':').pop() || name
}

function childElements(element: Element, name: string) {
  return Array.from(element.children).filter((child) => localName(child) === name)
}

function columnIndex(ref: string) {
  const letters = /^[A-Z]+/i.exec(ref)?.[0]?.toUpperCase() ?? ''
  let index = 0
  for (const letter of letters) index = index * 26 + letter.charCodeAt(0) - 64
  return Math.max(0, index - 1)
}

function cellValue(value: string, type: string | null): string | number | boolean | null {
  if (value === '') return null
  if (type === 's') return value
  if (type === 'b') return value === '1' || value.toLowerCase() === 'true'
  if (type === 'str' || type === 'inlineStr' || type === 'e') return value
  const number = Number(value)
  return Number.isFinite(number) && value.trim() !== '' ? number : value
}

const BUILTIN_DATE_STYLES = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 30, 36, 45, 46, 47, 50, 57])

function dateStyles(entries: Map<string, ZipEntry>) {
  const styles: number[] = []
  const custom = new Set<number>()
  const stylesEntry = entries.get('xl/styles.xml')
  if (!stylesEntry) return { styles, custom }

  const doc = xml(decoder.decode(stylesEntry.data))
  for (const format of Array.from(doc.getElementsByTagName('numFmt'))) {
    const id = Number(format.getAttribute('numFmtId'))
    const code = format.getAttribute('formatCode') ?? ''
    if (id >= 164 && /[ymdhs]/i.test(code) && !/^\[/i.test(code)) custom.add(id)
  }
  const cellXfs = doc.getElementsByTagName('cellXfs')[0]
  for (const xf of Array.from(cellXfs?.children ?? [])) {
    if (localName(xf) === 'xf') styles.push(Number(xf.getAttribute('numFmtId') ?? 0))
  }
  return { styles, custom }
}

function excelDate(serial: number) {
  if (serial < 1) return serial
  const date = new Date(Math.round((serial - 25569) * 86_400_000))
  if (!Number.isFinite(date.getTime())) return serial
  return serial % 1 === 0 ? date.toISOString().slice(0, 10) : date.toISOString().replace('.000Z', 'Z')
}

function normalizeRows(rows: (string | number | boolean | null)[][]) {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0)
  return rows.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? null))
}

function readXlsxEntries(entries: ZipEntry[]): Sheet[] {
  const byName = new Map(entries.map((entry) => [entry.name.replace(/^\//, ''), entry]))
  const workbook = byName.get('xl/workbook.xml')
  if (!workbook) throw new Error('This XLSX file has no xl/workbook.xml.')

  const shared: string[] = []
  const sharedEntry = byName.get('xl/sharedStrings.xml')
  if (sharedEntry) {
    for (const item of Array.from(xml(decoder.decode(sharedEntry.data)).getElementsByTagName('si'))) {
      shared.push(Array.from(item.getElementsByTagName('t')).map((node) => node.textContent ?? '').join(''))
    }
  }

  const relsEntry = byName.get('xl/_rels/workbook.xml.rels')
  const rels = new Map<string, string>()
  if (relsEntry) {
    for (const rel of Array.from(xml(decoder.decode(relsEntry.data)).getElementsByTagName('Relationship'))) {
      const id = rel.getAttribute('Id')
      const target = rel.getAttribute('Target')
      if (id && target) rels.set(id, target.replace(/^\/?xl\//, '').replace(/^\//, ''))
    }
  }

  const { styles: styleFormats, custom } = dateStyles(byName)
  const isDateStyle = (index: number) =>
    index >= 0 && (BUILTIN_DATE_STYLES.has(styleFormats[index] ?? 0) || custom.has(styleFormats[index] ?? 0))

  const doc = xml(decoder.decode(workbook.data))
  const sheets: Sheet[] = []
  const sheetNodes = Array.from(doc.getElementsByTagName('sheet'))
  for (let index = 0; index < sheetNodes.length; index++) {
    const node = sheetNodes[index]
    const name = node.getAttribute('name') || `Sheet${index + 1}`
    const id = node.getAttribute('r:id')
      ?? node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
      ?? ''
    const path = rels.get(id) ?? `worksheets/sheet${index + 1}.xml`
    const entry = byName.get(`xl/${path.replace(/^\/?xl\//, '')}`)
    if (!entry) continue

    const rows: (string | number | boolean | null)[][] = []
    for (const rowNode of Array.from(xml(decoder.decode(entry.data)).getElementsByTagName('row'))) {
      const row: (string | number | boolean | null)[] = []
      let cursor = 0
      for (const cell of childElements(rowNode, 'c')) {
        const ref = cell.getAttribute('r') ?? ''
        const target = ref ? columnIndex(ref) : cursor
        while (row.length < target) row.push(null)
        const type = cell.getAttribute('t')
        const raw = childElements(cell, 'v')[0]?.textContent ?? ''
        const inline = childElements(cell, 'is')[0]
        let value = type === 'inlineStr'
          ? Array.from(inline?.getElementsByTagName('t') ?? []).map((node) => node.textContent ?? '').join('')
          : type === 's'
            ? shared[Number(raw)] ?? ''
            : cellValue(raw, type)
        if (typeof value === 'number' && isDateStyle(Number(cell.getAttribute('s') ?? -1))) value = excelDate(value)
        row[target] = value
        cursor = target + 1
      }
      rows.push(row)
    }
    sheets.push({ name, rows: normalizeRows(rows) })
  }

  if (!sheets.length) throw new Error('No worksheets were found in this XLSX file.')
  return sheets
}

function odsValue(cell: Element): string | number | boolean | null {
  const type = cell.getAttribute('office:value-type') ?? cell.getAttributeNS('urn:oasis:names:tc:opendocument:xmlns:office:1.0', 'value-type')
  const text = Array.from(cell.getElementsByTagName('text:p')).map((node) => node.textContent ?? '').join('\n')
  if (type === 'boolean') return (cell.getAttribute('office:boolean-value') ?? 'false') === 'true'
  if (type === 'float' || type === 'percentage' || type === 'currency') {
    const value = Number(cell.getAttribute('office:value'))
    return Number.isFinite(value) ? value : text
  }
  if (type === 'date') return cell.getAttribute('office:date-value') ?? text
  if (type === 'time') return cell.getAttribute('office:time-value') ?? text
  return text || null
}

function readOdsContent(markup: string): Sheet[] {
  const doc = xml(markup)
  const sheets: Sheet[] = []
  for (const table of Array.from(doc.getElementsByTagName('table:table'))) {
    const name = table.getAttribute('table:name') ?? `Sheet${sheets.length + 1}`
    const rows: (string | number | boolean | null)[][] = []
    for (const rowNode of childElements(table, 'table-row')) {
      const rowRepeat = Math.min(1000, Math.max(1, Number(rowNode.getAttribute('table:number-rows-repeated') ?? 1)))
      const row: (string | number | boolean | null)[] = []
      for (const cell of childElements(rowNode, 'table-cell').concat(childElements(rowNode, 'covered-table-cell'))) {
        const repeat = Math.min(1000, Math.max(1, Number(cell.getAttribute('table:number-columns-repeated') ?? 1)))
        const value = odsValue(cell)
        for (let i = 0; i < repeat; i++) row.push(value)
      }
      for (let i = 0; i < rowRepeat; i++) rows.push([...row])
    }
    const last = rows[rows.length - 1]
    if (last && last.every((value) => value === null || value === '')) rows.pop()
    sheets.push({ name, rows: normalizeRows(rows) })
  }
  if (!sheets.length) throw new Error('No worksheets were found in this ODS file.')
  return sheets
}

function readSheets(source: SpreadsheetInput, buffer: ArrayBuffer): Promise<Sheet[]> | Sheet[] {
  if ((LEGACY_SPREADSHEETS as readonly string[]).includes(source)) return legacyWorkbook({ buffer })
  if (source === 'fods') return readOdsContent(decoder.decode(buffer))
  if (source === 'ods' || source === 'ots') {
    return readZip(buffer).then((entries) => {
      const content = entries.find((entry) => entry.name === 'content.xml')
      if (!content) throw new Error('This ODS file has no content.xml.')
      return readOdsContent(decoder.decode(content.data))
    })
  }
  return readZip(buffer).then(readXlsxEntries)
}

function csvCell(value: string | number | boolean | null, delimiter: string) {
  const text = value === null ? '' : String(value)
  return text.includes(delimiter) || text.includes('"') || text.includes('\n')
    ? `"${text.replace(/"/g, '""')}"`
    : text
}

function rowsToCsv(rows: (string | number | boolean | null)[][], delimiter: string) {
  return rows.map((row) => row.map((cell) => csvCell(cell, delimiter)).join(delimiter)).join('\n')
}

function sheetObjects(sheet: Sheet) {
  const [headers = [], ...rows] = sheet.rows
  const keys = headers.map((header, index) => String(header ?? `col_${index + 1}`))
  return rows.map((row) => Object.fromEntries(keys.map((key, index) => [key, row[index] ?? null])))
}

function sheetJson(sheets: Sheet[]) {
  const payload = sheets.length === 1
    ? sheetObjects(sheets[0])
    : Object.fromEntries(sheets.map((sheet) => [sheet.name, sheetObjects(sheet)]))
  return JSON.stringify(payload, null, 2)
}

function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function sheetsToHtml(sheets: Sheet[]) {
  const sections = sheets.map((sheet) => {
    const [headers = [], ...rows] = sheet.rows
    return `<section><h2>${escapeHtml(sheet.name)}</h2><table>\n<thead><tr>${headers.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('')}</tr></thead>\n<tbody>${rows.map((row) => `<tr>${headers.map((_, index) => `<td>${escapeHtml(row[index])}</td>`).join('')}</tr>`).join('\n')}</tbody>\n</table></section>`
  })
  return `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Converted Spreadsheet</title></head>\n<body>\n${sections.join('\n')}\n</body>\n</html>`
}

function sheetsToMarkdown(sheets: Sheet[]) {
  return sheets.map((sheet) => {
    const [headers = [], ...rows] = sheet.rows
    const cell = (value: unknown) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
    return [
      `## ${sheet.name}`,
      '',
      `| ${headers.map(cell).join(' | ')} |`,
      `| ${headers.map(() => '---').join(' | ')} |`,
      ...rows.map((row) => `| ${headers.map((_, index) => cell(row[index])).join(' | ')} |`),
    ].join('\n')
  }).join('\n\n')
}

function sheetsToXml(sheets: Sheet[]) {
  const cell = (value: unknown) => escapeHtml(value)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<spreadsheet>\n${sheets.map((sheet) =>
    `  <sheet name="${escapeHtml(sheet.name)}">\n${sheet.rows.map((row) =>
      `    <row>${row.map((value) => `<cell>${cell(value)}</cell>`).join('')}</row>`
    ).join('\n')}\n  </sheet>`
  ).join('\n')}\n</spreadsheet>`
}

function columnName(index: number) {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  }
  return name
}

function xlsxSheet(rows: (string | number | boolean | null)[][]) {
  const body = rows.map((row, rowIndex) => {
    const cells = row.map((value, column) => {
      const ref = `${columnName(column)}${rowIndex + 1}`
      if (value === null) return ''
      if (typeof value === 'number') return `<c r="${ref}"><v>${value}</v></c>`
      if (typeof value === 'boolean') return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeHtml(value)}</t></is></c>`
    }).join('')
    return `<row r="${rowIndex + 1}">${cells}</row>`
  }).join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`
}

async function writeXlsx(sheets: Sheet[]) {
  const safeSheets = sheets.map((sheet, index) => ({ ...sheet, name: sheet.name || `Sheet${index + 1}` }))
  const entries: ZipEntry[] = [
    {
      name: '[Content_Types].xml',
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${safeSheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    },
    {
      name: '_rels/.rels',
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    },
    {
      name: 'xl/workbook.xml',
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${safeSheets.map((sheet, index) => `<sheet name="${escapeHtml(sheet.name.slice(0, 31))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`),
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${safeSheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}</Relationships>`),
    },
    ...safeSheets.map((sheet, index) => ({ name: `xl/worksheets/sheet${index + 1}.xml`, data: encoder.encode(xlsxSheet(sheet.rows)) })),
  ]
  return writeZip(entries)
}

function odsCell(value: string | number | boolean | null) {
  if (value === null) return '<table:table-cell/>'
  if (typeof value === 'number') return `<table:table-cell office:value-type="float" office:value="${value}"><text:p>${value}</text:p></table:table-cell>`
  if (typeof value === 'boolean') return `<table:table-cell office:value-type="boolean" office:boolean-value="${value}"><text:p>${value}</text:p></table:table-cell>`
  return `<table:table-cell office:value-type="string"><text:p>${escapeHtml(value)}</text:p></table:table-cell>`
}

function writeOds(sheets: Sheet[]) {
  const content = `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:spreadsheet>${sheets.map((sheet) =>
    `<table:table table:name="${escapeHtml(sheet.name)}">${sheet.rows.map((row) => `<table:table-row>${row.map(odsCell).join('')}</table:table-row>`).join('')}</table:table>`
  ).join('')}</office:spreadsheet></office:body></office:document-content>`
  const styles = '<?xml version="1.0" encoding="UTF-8"?><office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:styles/></office:document-styles>'
  const manifest = `<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>`
  return writeZip([
    { name: 'mimetype', data: encoder.encode('application/vnd.oasis.opendocument.spreadsheet'), store: true },
    { name: 'content.xml', data: encoder.encode(content) },
    { name: 'styles.xml', data: encoder.encode(styles) },
    { name: 'META-INF/manifest.xml', data: encoder.encode(manifest) },
  ])
}

/** Turn parsed JSON/CSV data into one sheet for the XLSX/ODS writers. */
export function sheetFromJson(value: unknown): Sheet {
  const cell = (item: unknown): string | number | boolean | null =>
    item === null || item === undefined ? null
      : typeof item === 'number' || typeof item === 'boolean' ? item
      : typeof item === 'object' ? JSON.stringify(item)
      : String(item)

  if (Array.isArray(value)) {
    const objects: Record<string, unknown>[] = value.map((row) =>
      row && typeof row === 'object' && !Array.isArray(row) ? row as Record<string, unknown> : { value: row }
    )
    const headers = Array.from(new Set(objects.flatMap((row) => Object.keys(row))))
    return { name: 'Sheet1', rows: [headers, ...objects.map((row) => headers.map((header) => cell(row[header])))] }
  }
  if (value && typeof value === 'object') {
    return {
      name: 'Sheet1',
      rows: [['key', 'value'], ...Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cell(item)])],
    }
  }
  return { name: 'Sheet1', rows: [['value'], [cell(value)]] }
}

export function writeSpreadsheet(sheets: Sheet[], target: WorkbookOutput) {
  if (target === 'xlsx') return writeXlsx(sheets)
  if (target === 'ods') return writeOds(sheets)
  return legacyWorkbook({ sheets, target })
}

export async function convertSpreadsheet(
  file: File,
  source: SpreadsheetInput,
  target: SpreadsheetOutput
): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  const sheets = await readSheets(source, buffer)
  if (!sheets.length) throw new Error('This spreadsheet has no readable sheets.')

  if (isWorkbookOutput(target)) return writeSpreadsheet(sheets, target)

  const text = target === 'csv' ? rowsToCsv(sheets[0].rows, ',')
    : target === 'tsv' ? rowsToCsv(sheets[0].rows, '\t')
    : target === 'json' ? sheetJson(sheets)
    : target === 'md' ? sheetsToMarkdown(sheets)
    : target === 'html' ? sheetsToHtml(sheets)
    : sheetsToXml(sheets)
  return new Blob([text], { type: target === 'json' ? 'application/json;charset=utf-8' : `text/${target === 'html' ? 'html' : 'plain'};charset=utf-8` })
}
