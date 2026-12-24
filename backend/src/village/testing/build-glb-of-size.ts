import {buildGlb} from './build-glb.ts'

// The size is a multiple of four, as every GLB's is.
export function buildGlbOfSize(size: number): Buffer {
  const binarySize = size - buildPadded(size, 4).length + 4
  return buildPadded(size, binarySize)
}

// Names the binary's size in a string of fixed width, so that the JSON is as
// long whatever the size.
function buildPadded(widest: number, binarySize: number): Buffer {
  const width = String(widest).length
  return buildGlb({
    gltf: {
      buffers: [{byteLength: binarySize}],
      extras: {padding: ' '.repeat(width - String(binarySize).length)}
    },
    binary: Buffer.alloc(binarySize)
  })
}
