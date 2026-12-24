import {BoxGeometry} from 'three'

const JSON_CHUNK_TYPE = 0x4e4f534a
const BINARY_CHUNK_TYPE = 0x004e4942

type Vector = readonly [number, number, number]

// A GLB file with a red box of this size around `middle`.
export function buildTestModelFile(
  size: Vector,
  middle: Vector = [0, 0, 0],
  gltf: Record<string, unknown> = {}
): ArrayBuffer {
  const positions = new Float32Array(
    new BoxGeometry(...size)
      .translate(...middle)
      .toNonIndexed()
      .getAttribute('position').array
  )
  const [min, max] = [-0.5, 0.5].map((side) =>
    size.map((length, axis) => (middle[axis] ?? 0) + side * length)
  )
  const json = JSON.stringify({
    asset: {version: '2.0'},
    scenes: [{nodes: [0]}],
    nodes: [{mesh: 0}],
    meshes: [{primitives: [{attributes: {POSITION: 0}, material: 0}]}],
    materials: [{pbrMetallicRoughness: {baseColorFactor: [1, 0, 0, 1]}}],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: positions.length / 3,
        type: 'VEC3',
        min,
        max
      }
    ],
    bufferViews: [{buffer: 0, byteLength: positions.byteLength}],
    buffers: [{byteLength: positions.byteLength}],
    ...gltf
  })
  const paddedJson = json.padEnd(Math.ceil(json.length / 4) * 4)
  const file = new ArrayBuffer(
    12 + 8 + paddedJson.length + 8 + positions.byteLength
  )
  const view = new DataView(file)
  const bytes = new Uint8Array(file)
  const binaryOffset = 20 + paddedJson.length
  bytes.set(new TextEncoder().encode('glTF'))
  view.setUint32(4, 2, true)
  view.setUint32(8, file.byteLength, true)
  view.setUint32(12, paddedJson.length, true)
  view.setUint32(16, JSON_CHUNK_TYPE, true)
  bytes.set(new TextEncoder().encode(paddedJson), 20)
  view.setUint32(binaryOffset, positions.byteLength, true)
  view.setUint32(binaryOffset + 4, BINARY_CHUNK_TYPE, true)
  bytes.set(new Uint8Array(positions.buffer), binaryOffset + 8)
  return file
}
