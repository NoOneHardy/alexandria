const JSON_LENGTH_OFFSET = 12
const JSON_OFFSET = 20

// For a file known to be valid GLB, whose first chunk is always its JSON.
export function readGlbJson(glb: Buffer): unknown {
  const end = JSON_OFFSET + glb.readUInt32LE(JSON_LENGTH_OFFSET)
  return JSON.parse(glb.toString('utf8', JSON_OFFSET, end))
}
