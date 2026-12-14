import * as z from 'zod'
import {assumptionTextSchema} from './assumption-text-schema.ts'
import {coreStatementSchema} from './core-statement-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {questionTextSchema} from './question-text-schema.ts'
import {scaleSchema} from './scale-schema.ts'
import {titleSchema} from './title-schema.ts'

export const captureIdeaSchema = z.object({
  title: titleSchema,
  coreStatement: coreStatementSchema,
  ideaType: ideaTypeSchema,
  scale: scaleSchema.optional(),
  problemIds: z.array(z.string()).default([]),
  questions: z.array(questionTextSchema).default([]),
  assumptions: z.array(assumptionTextSchema).default([])
})

export type CaptureIdea = z.infer<typeof captureIdeaSchema>
