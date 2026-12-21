import * as z from 'zod'
import {buildMergeOriginalsSchema} from './build-merge-originals-schema.ts'
import {coreStatementSchema} from './core-statement-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {titleSchema} from './title-schema.ts'
import {versionBodySchema} from './version-body-schema.ts'

export const mergeIdeasSchema = z.object({
  originals: buildMergeOriginalsSchema(
    ideaIdSchema.extend(versionBodySchema.shape),
    ({ideaId}) => ideaId
  ),
  title: titleSchema,
  coreStatement: coreStatementSchema,
  ideaType: ideaTypeSchema.exclude(['other'])
})

export type MergeIdeas = z.infer<typeof mergeIdeasSchema>
