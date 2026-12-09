/** Serialize complete, sequentially numbered PDF objects with byte offsets. */
export function writePdfObjects(objects: string[]) {
  const encoder = new TextEncoder()
  const header = '%PDF-1.4\n'
  let length = header.length
  const offsets = [0]
  const parts = objects.map((object) => {
    offsets.push(length)
    const bytes = encoder.encode(object)
    length += bytes.length
    return bytes
  })
  const entries = offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  const footer = `xref\n0 ${offsets.length}\n0000000000 65535 f \n${entries}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`
  return new Blob([header, ...parts, footer], { type: 'application/pdf' })
}
