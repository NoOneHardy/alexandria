import {KETTLE_TEXTURE} from './kettle-texture.ts'

// Only the header of the image says how large it is.
export function buildGltfOfPixels(
  width: number,
  height: number,
  textureCount = 1
): Record<string, unknown> {
  const [prefix, content = ''] = KETTLE_TEXTURE.split(',')
  const png = Buffer.from(content, 'base64')
  png.writeUInt32BE(width, 16)
  png.writeUInt32BE(height, 20)
  return {
    images: [{uri: `${String(prefix)},${png.toString('base64')}`}],
    textures: Array(textureCount).fill({source: 0})
  }
}
