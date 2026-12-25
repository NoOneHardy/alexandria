import * as z from 'zod'
import {chosenLinkSchema} from './chosen-link-schema.ts'
import {entryDraftSchema} from './entry-draft-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {problemSchema} from './problem-schema.ts'
import {scaleSchema} from './scale-schema.ts'

/** What someone typed while capturing an Idea, finished or not. */
export const captureIdeaDraftSchema = z.object({
  title: z.string(),
  coreStatement: z.string(),
  ideaType: ideaTypeSchema.nullable(),
  scale: scaleSchema.nullable(),
  problems: z.array(problemSchema.pick({id: true, title: true})),
  links: z.array(chosenLinkSchema),
  questions: z.array(entryDraftSchema),
  assumptions: z.array(entryDraftSchema)
})

export type CaptureIdeaDraft = z.infer<typeof captureIdeaDraftSchema>
