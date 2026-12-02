export type MeshTarget = 'obj' | 'stl' | 'ply' | 'gltf' | 'glb'

export interface Mesh {
  vertices: [number, number, number][]
  faces: number[][]
}

interface GltfDocument {
  buffers?: { uri?: string; byteLength: number }[]
  bufferViews?: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }[]
  accessors?: {
    bufferView?: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
    min?: number[]
    max?: number[]
  }[]
  meshes?: { primitives: { attributes: Record<string, number>; indices?: number }[] }[]
}

const decode = (buffer: ArrayBuffer | Uint8Array) => new TextDecoder('utf-8', { fatal: false }).decode(buffer)

function parseObj(text: string): Mesh {
  const vertices: [number, number, number][] = []
  const faces: number[][] = []

  for (const line of text.split(/\r?\n/)) {
    const parts = line.trim().split(/\s+/)
    if (parts[0] === 'v' && parts.length >= 4) {
      vertices.push([Number(parts[1]), Number(parts[2]), Number(parts[3])])
    } else if (parts[0] === 'f' && parts.length >= 4) {
      const indices = parts.slice(1).map((token) => {
        const raw = Number(token.split('/')[0])
        return raw > 0 ? raw - 1 : vertices.length + raw
      }).filter((index) => Number.isInteger(index) && index >= 0 && index < vertices.length)
      for (let i = 1; i + 1 < indices.length; i++) faces.push([indices[0], indices[i], indices[i + 1]])
    }
  }
  if (!vertices.length || !faces.length) throw new Error('No triangles were found in this OBJ file.')
  return { vertices, faces }
}

function parseStl(buffer: ArrayBuffer): Mesh {
  const view = new DataView(buffer)
  const triangleCount = buffer.byteLength >= 84 ? view.getUint32(80, true) : 0
  const looksBinary = triangleCount > 0 && 84 + triangleCount * 50 === buffer.byteLength

  if (looksBinary) {
    const vertices: [number, number, number][] = []
    const faces: number[][] = []
    for (let i = 0; i < triangleCount; i++) {
      const base = 84 + i * 50 + 12
      const offset = vertices.length
      vertices.push(
        [view.getFloat32(base, true), view.getFloat32(base + 4, true), view.getFloat32(base + 8, true)],
        [view.getFloat32(base + 12, true), view.getFloat32(base + 16, true), view.getFloat32(base + 20, true)],
        [view.getFloat32(base + 24, true), view.getFloat32(base + 28, true), view.getFloat32(base + 32, true)],
      )
      faces.push([offset, offset + 1, offset + 2])
    }
    return { vertices, faces }
  }

  const text = decode(buffer)
  const vertices: [number, number, number][] = []
  const faces: number[][] = []
  const vertex = /vertex\s+(-?[\d.eE+]+)\s+(-?[\d.eE+]+)\s+(-?[\d.eE+]+)/g
  let match: RegExpExecArray | null
  while ((match = vertex.exec(text))) {
    const offset = vertices.length
    vertices.push([Number(match[1]), Number(match[2]), Number(match[3])])
    if (offset % 3 === 2) faces.push([offset - 2, offset - 1, offset])
  }
  if (!vertices.length) throw new Error('No triangles were found in this STL file.')
  return { vertices, faces }
}

const PLY_TYPES: Record<string, { size: number; read: (view: DataView, offset: number) => number }> = {
  char: { size: 1, read: (v, o) => v.getInt8(o) },
  uchar: { size: 1, read: (v, o) => v.getUint8(o) },
  int8: { size: 1, read: (v, o) => v.getInt8(o) },
  uint8: { size: 1, read: (v, o) => v.getUint8(o) },
  short: { size: 2, read: (v, o) => v.getInt16(o, true) },
  ushort: { size: 2, read: (v, o) => v.getUint16(o, true) },
  int16: { size: 2, read: (v, o) => v.getInt16(o, true) },
  uint16: { size: 2, read: (v, o) => v.getUint16(o, true) },
  int: { size: 4, read: (v, o) => v.getInt32(o, true) },
  uint: { size: 4, read: (v, o) => v.getUint32(o, true) },
  int32: { size: 4, read: (v, o) => v.getInt32(o, true) },
  uint32: { size: 4, read: (v, o) => v.getUint32(o, true) },
  float: { size: 4, read: (v, o) => v.getFloat32(o, true) },
  float32: { size: 4, read: (v, o) => v.getFloat32(o, true) },
  double: { size: 8, read: (v, o) => v.getFloat64(o, true) },
  float64: { size: 8, read: (v, o) => v.getFloat64(o, true) },
}

function parsePly(buffer: ArrayBuffer): Mesh {
  const bytes = new Uint8Array(buffer)
  const headerEnd = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 65_536))).indexOf('end_header')
  if (headerEnd < 0) throw new Error('This PLY file has no readable header.')
  const headerText = new TextDecoder().decode(bytes.subarray(0, headerEnd))
  const headerLines = headerText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const binary = headerLines.some((line) => line === 'format binary_little_endian 1.0')

  const elements: { name: string; count: number; properties: { name: string; type: string; list?: string }[] }[] = []
  for (const line of headerLines) {
    const parts = line.split(/\s+/)
    if (parts[0] === 'element') elements.push({ name: parts[1], count: Number(parts[2]), properties: [] })
    else if (parts[0] === 'property' && elements.length) {
      const target = elements[elements.length - 1]
      if (parts[1] === 'list') target.properties.push({ name: parts[4], type: parts[3], list: parts[2] })
      else target.properties.push({ name: parts[2], type: parts[1] })
    }
  }

  const vertices: [number, number, number][] = []
  const faces: number[][] = []
  let offset = headerEnd + 'end_header'.length
  while (bytes[offset] === 13 || bytes[offset] === 10) offset++

  if (!binary) {
    const rows = new TextDecoder().decode(bytes.subarray(offset)).split(/\r?\n/).filter((line) => line.trim())
    let cursor = 0
    for (const element of elements) {
      for (let i = 0; i < element.count; i++) {
        const values = (rows[cursor++] ?? '').trim().split(/\s+/).map(Number)
        if (element.name === 'vertex') vertices.push([values[0], values[1], values[2]])
        else if (element.name === 'face') faces.push(values.slice(1, values[0] + 1))
      }
    }
    return { vertices, faces }
  }

  const view = new DataView(buffer)
  for (const element of elements) {
    for (let i = 0; i < element.count; i++) {
      const values: Record<string, number> = {}
      let list: number[] | null = null
      for (const property of element.properties) {
        if (property.list) {
          const counter = PLY_TYPES[property.list]
          const count = counter.read(view, offset)
          offset += counter.size
          const item = PLY_TYPES[property.type]
          list = []
          for (let n = 0; n < count; n++) {
            list.push(item.read(view, offset))
            offset += item.size
          }
        } else {
          const type = PLY_TYPES[property.type]
          values[property.name] = type.read(view, offset)
          offset += type.size
        }
      }
      if (element.name === 'vertex') vertices.push([values.x, values.y, values.z])
      else if (element.name === 'face' && list) faces.push(list)
    }
  }
  if (!vertices.length) throw new Error('No vertices were found in this PLY file.')
  return { vertices, faces }
}

const GLTF_COMPONENTS: Record<number, { size: number; read: (view: DataView, offset: number) => number }> = {
  5120: { size: 1, read: (v, o) => v.getInt8(o) },
  5121: { size: 1, read: (v, o) => v.getUint8(o) },
  5122: { size: 2, read: (v, o) => v.getInt16(o, true) },
  5123: { size: 2, read: (v, o) => v.getUint16(o, true) },
  5125: { size: 4, read: (v, o) => v.getUint32(o, true) },
  5126: { size: 4, read: (v, o) => v.getFloat32(o, true) },
}

const GLTF_TYPES: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }

function readAccessor(document: GltfDocument, buffers: Uint8Array[], index: number): number[][] {
  const accessor = document.accessors?.[index]
  if (!accessor) throw new Error(`glTF accessor ${index} is missing.`)
  const components = GLTF_TYPES[accessor.type] ?? 1
  const component = GLTF_COMPONENTS[accessor.componentType]
  if (!component) throw new Error('This glTF accessor uses an unsupported component type.')
  const view = accessor.bufferView === undefined ? undefined : document.bufferViews?.[accessor.bufferView]
  const buffer = view ? buffers[view.buffer] : undefined
  const start = view ? (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) : 0
  const stride = view?.byteStride ?? component.size * components
  const data = buffer ? new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength) : undefined

  return Array.from({ length: accessor.count }, (_, row) =>
    Array.from({ length: components }, (_, column) => {
      if (!data) return 0
      return component.read(data, start + row * stride + column * component.size)
    })
  )
}

function decodeDataUri(uri: string) {
  const comma = uri.indexOf(',')
  if (comma < 0) throw new Error('This glTF data URI is malformed.')
  const meta = uri.slice(0, comma)
  const payload = uri.slice(comma + 1)
  if (!/;base64/i.test(meta)) return new TextEncoder().encode(decodeURIComponent(payload))
  const binary = atob(payload)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

function parseGltf(buffer: ArrayBuffer, source: string): Mesh {
  let document: GltfDocument
  let binary: Uint8Array | undefined
  let offset = 0

  if (source === 'glb') {
    const view = new DataView(buffer)
    if (buffer.byteLength < 12 || view.getUint32(0, true) !== 0x46546c67) {
      throw new Error('This is not a valid GLB file.')
    }
    const length = view.getUint32(8, true)
    let json: string | undefined
    offset = 12
    while (offset + 8 <= Math.min(length, buffer.byteLength)) {
      const chunkLength = view.getUint32(offset, true)
      const chunkType = view.getUint32(offset + 4, true)
      const chunk = new Uint8Array(buffer, offset + 8, chunkLength)
      if (chunkType === 0x4e4f534a) json = decode(chunk)
      else if (chunkType === 0x004e4942) binary = chunk
      offset += 8 + chunkLength
    }
    if (!json) throw new Error('This GLB file has no JSON chunk.')
    document = JSON.parse(json) as GltfDocument
  } else {
    document = JSON.parse(decode(buffer)) as GltfDocument
  }

  const buffers = (document.buffers ?? []).map((entry) => {
    if (!entry.uri) {
      if (binary) return binary
      throw new Error('This glTF file references an external .bin file. Use the self-contained .glb form instead.')
    }
    if (!entry.uri.startsWith('data:')) {
      throw new Error('External glTF buffers cannot be read. Use a .glb file or embed the buffer as a data URI.')
    }
    return decodeDataUri(entry.uri)
  })

  const vertices: [number, number, number][] = []
  const faces: number[][] = []
  for (const mesh of document.meshes ?? []) {
    for (const primitive of mesh.primitives) {
      const positionAccessor = primitive.attributes.POSITION
      if (positionAccessor === undefined) continue
      const positions = readAccessor(document, buffers, positionAccessor)
      const base = vertices.length
      for (const position of positions) vertices.push([position[0] ?? 0, position[1] ?? 0, position[2] ?? 0])

      const indices = primitive.indices === undefined
        ? positions.map((_, index) => index)
        : readAccessor(document, buffers, primitive.indices).map((value) => value[0])
      for (let i = 0; i + 2 < indices.length; i += 3) {
        faces.push([base + indices[i], base + indices[i + 1], base + indices[i + 2]])
      }
    }
  }

  if (!vertices.length || !faces.length) throw new Error('No triangles were found in this glTF file.')
  return { vertices, faces }
}

export function parseMesh(buffer: ArrayBuffer, source: string): Mesh {
  if (source === 'obj') return parseObj(decode(buffer))
  if (source === 'stl') return parseStl(buffer)
  if (source === 'ply') return parsePly(buffer)
  if (source === 'gltf' || source === 'glb') return parseGltf(buffer, source)
  throw new Error(`Reading .${source} meshes is not supported.`)
}

const round = (value: number) => Number(value.toFixed(6))

function normal(a: number[], b: number[], c: number[]) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const length = Math.hypot(n[0], n[1], n[2]) || 1
  return n.map((value) => round(value / length))
}

function base64(bytes: Uint8Array) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

function gltfPayload(mesh: Mesh) {
  const { vertices, faces } = mesh
  const indices: number[] = []
  for (const face of faces) {
    for (let i = 1; i + 1 < face.length; i++) indices.push(face[0], face[i], face[i + 1])
  }
  if (!indices.length) throw new Error('This mesh has no triangles to write.')

  const positions = new Float32Array(vertices.length * 3)
  vertices.forEach((vertex, index) => positions.set(vertex, index * 3))
  const triangles = new Uint32Array(indices)

  const positionBytes = new Uint8Array(positions.buffer)
  const indexBytes = new Uint8Array(triangles.buffer)
  const binary = new Uint8Array(positionBytes.length + indexBytes.length)
  binary.set(positionBytes)
  binary.set(indexBytes, positionBytes.length)

  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const vertex of vertices) {
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], vertex[axis])
      max[axis] = Math.max(max[axis], vertex[axis])
    }
  }

  const document = {
    asset: { version: '2.0', generator: 'BuiltWhileBroke' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 4 }] }],
    buffers: [{ byteLength: binary.length, uri: `data:application/octet-stream;base64,${base64(binary)}` }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positionBytes.length, target: 34962 },
      { buffer: 0, byteOffset: positionBytes.length, byteLength: indexBytes.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertices.length, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5125, count: triangles.length, type: 'SCALAR' },
    ],
  }
  return { document, binary }
}

function serializeGlb(mesh: Mesh) {
  const { document, binary } = gltfPayload(mesh)
  const json = new TextEncoder().encode(JSON.stringify(document))
  const jsonLength = Math.ceil(json.length / 4) * 4
  const binLength = Math.ceil(binary.length / 4) * 4
  const total = 12 + 8 + jsonLength + 8 + binLength
  const output = new Uint8Array(total)
  const view = new DataView(output.buffer)
  view.setUint32(0, 0x46546c67, true)
  view.setUint32(4, 2, true)
  view.setUint32(8, total, true)
  view.setUint32(12, jsonLength, true)
  view.setUint32(16, 0x4e4f534a, true)
  output.fill(0x20, 20, 20 + jsonLength)
  output.set(json, 20)
  const binStart = 20 + jsonLength
  view.setUint32(binStart, binLength, true)
  view.setUint32(binStart + 4, 0x004e4942, true)
  output.set(binary, binStart + 8)
  return output
}

export function serializeMesh(mesh: Mesh, target: MeshTarget, name = 'mesh'): string | Uint8Array {
  const { vertices, faces } = mesh

  if (target === 'gltf') return JSON.stringify(gltfPayload(mesh).document, null, 2)
  if (target === 'glb') return serializeGlb(mesh)

  if (target === 'obj') {
    return [
      `# Converted locally by BuiltWhileBroke`,
      ...vertices.map((v) => `v ${round(v[0])} ${round(v[1])} ${round(v[2])}`),
      ...faces.map((face) => `f ${face.map((index) => index + 1).join(' ')}`),
      '',
    ].join('\n')
  }

  if (target === 'stl') {
    const lines = [`solid ${name}`]
    for (const face of faces) {
      if (face.length < 3) continue
      const [a, b, c] = face.slice(0, 3).map((index) => vertices[index])
      if (!a || !b || !c) continue
      const n = normal(a, b, c)
      lines.push(`  facet normal ${n[0]} ${n[1]} ${n[2]}`, '    outer loop')
      for (const vertex of [a, b, c]) lines.push(`      vertex ${round(vertex[0])} ${round(vertex[1])} ${round(vertex[2])}`)
      lines.push('    endloop', '  endfacet')
    }
    lines.push(`endsolid ${name}`, '')
    return lines.join('\n')
  }

  const triangles = faces.filter((face) => face.length >= 3)
  return [
    'ply',
    'format ascii 1.0',
    'comment converted locally by BuiltWhileBroke',
    `element vertex ${vertices.length}`,
    'property float x',
    'property float y',
    'property float z',
    `element face ${triangles.length}`,
    'property list uchar int vertex_indices',
    'end_header',
    ...vertices.map((v) => `${round(v[0])} ${round(v[1])} ${round(v[2])}`),
    ...triangles.map((face) => `${face.length} ${face.join(' ')}`),
    '',
  ].join('\n')
}
