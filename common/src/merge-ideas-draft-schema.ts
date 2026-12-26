import * as z from 'zod'
import {mergeIdeasSchema} from './merge-ideas-schema.ts'

/** An unfinished Merge by hand, as someone left it. */
export const mergeIdeasDraftSchema = z.object({
  // The Title names an Idea that is deleted meanwhile.
  ideas: z.array(z.object({id: z.string(), title: z.string()})),
  title: z.string(),
  coreStatement: z.string(),
  ideaType: mergeIdeasSchema.shape.ideaType.nullable()
})

export type MergeIdeasDraft = z.infer<typeof mergeIdeasDraftSchema>
