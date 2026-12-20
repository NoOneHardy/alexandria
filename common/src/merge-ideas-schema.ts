import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {MERGE_ORIGINALS_MIN_COUNT} from './merge-originals-min-count.ts'
import {titleSchema} from './title-schema.ts'
import {versionBodySchema} from './version-body-schema.ts'

export const mergeIdeasSchema = z.object({
  originals: z
    .array(ideaIdSchema.extend(versionBodySchema.shape))
    .min(MERGE_ORIGINALS_MIN_COUNT)
    .refine(
      (originals) =>
        new Set(originals.map(({ideaId}) => ideaId)).size === originals.length,
      'An Idea can be merged only once'
    ),
  title: titleSchema,
  coreStatement: coreStatementSchema,
  ideaType: ideaTypeSchema.exclude(['other'])
})

export type MergeIdeas = z.infer<typeof mergeIdeasSchema>
