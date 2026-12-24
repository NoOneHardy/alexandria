const JSON_CHUNK_TYPE = 0x4e4f534a
const BINARY_CHUNK_TYPE = 0x004e4942
const HEADER_LENGTH = 12
const CHUNK_HEADER_LENGTH = 8

interface GlbParts {
  gltf?: Record<string, unknown>
  binary?: Buffer
}

export function buildGlb({gltf = {}, binary}: GlbParts = {}): Buffer {
  const chunks = [
    buildChunk(
      JSON_CHUNK_TYPE,
      padToFourBytes(
        Buffer.from(JSON.stringify({asset: {version: '2.0'}, ...gltf}))
      )
    ),
    ...(binary === undefined ? [] : [buildChunk(BINARY_CHUNK_TYPE, binary)])
  ]
  const header = Buffer.alloc(HEADER_LENGTH)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(
    HEADER_LENGTH + chunks.reduce((total, {length}) => total + length, 0),
    8
  )
  return Buffer.concat([header, ...chunks])
}

function padToFourBytes(json: Buffer): Buffer {
  return Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, ' ')])
}

function buildChunk(type: number, content: Buffer): Buffer {
  const header = Buffer.alloc(CHUNK_HEADER_LENGTH)
  header.writeUInt32LE(content.length, 0)
  header.writeUInt32LE(type, 4)
  return Buffer.concat([header, content])
}
