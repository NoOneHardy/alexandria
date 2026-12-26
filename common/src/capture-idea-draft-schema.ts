import * as z from 'zod'
import {chosenLinkSchema} from './chosen-link-schema.ts'
import {chosenProblemSchema} from './chosen-problem-schema.ts'
import {entryDraftSchema} from './entry-draft-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {scaleSchema} from './scale-schema.ts'

/** What someone typed while capturing an Idea, finished or not. */
export const captureIdeaDraftSchema = z.object({
  title: z.string(),
  coreStatement: z.string(),
  ideaType: ideaTypeSchema.nullable(),
  scale: scaleSchema.nullable(),
  problems: z.array(chosenProblemSchema),
  /** The Problem the form was opened for, which is linked from the start. */
  forProblemId: z.string().nullable(),
  links: z.array(chosenLinkSchema),
  questions: z.array(entryDraftSchema),
  assumptions: z.array(entryDraftSchema)
})

export type CaptureIdeaDraft = z.infer<typeof captureIdeaDraftSchema>
