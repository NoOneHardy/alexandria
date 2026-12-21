import * as z from 'zod'
import {MERGE_ORIGINALS_MIN_COUNT} from './merge-originals-min-count.ts'

/** The Ideas to Merge, each given as `itemSchema` says. */
export function buildMergeOriginalsSchema<Item extends z.ZodType>(
  itemSchema: Item,
  readIdeaId: (original: z.output<Item>) => string
) {
  return z
    .array(itemSchema)
    .min(MERGE_ORIGINALS_MIN_COUNT)
    .refine(
      (originals) =>
        new Set(originals.map(readIdeaId)).size === originals.length,
      'An Idea can be merged only once'
    )
}
