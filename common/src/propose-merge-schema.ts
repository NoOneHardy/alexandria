import * as z from 'zod'
import {buildMergeOriginalsSchema} from './build-merge-originals-schema.ts'
import {mergeIdeasSchema} from './merge-ideas-schema.ts'
import {proposalReasonSchema} from './proposal-reason-schema.ts'

export const proposeMergeSchema = mergeIdeasSchema
  .omit({originals: true})
  .extend({
    ideaIds: buildMergeOriginalsSchema(z.string(), (ideaId) => ideaId),
    reason: proposalReasonSchema
  })

export type ProposeMerge = z.infer<typeof proposeMergeSchema>
