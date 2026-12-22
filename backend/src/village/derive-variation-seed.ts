import {createHash} from 'node:crypto'

export function deriveVariationSeed(ideaId: string): number {
  return createHash('sha256').update(ideaId).digest().readUInt32BE()
}
