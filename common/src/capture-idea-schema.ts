import * as z from 'zod'
import {assumptionTextSchema} from './assumption-text-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {questionTextSchema} from './question-text-schema.ts'
import {titleSchema} from './title-schema.ts'

export const coreStatementMaxLength = 500

const sentenceSchema = z.string().trim().min(1).max(coreStatementMaxLength)

export const captureIdeaSchema = z.object({
  title: titleSchema,
  coreStatement: sentenceSchema,
  ideaType: ideaTypeSchema,
  problemIds: z.array(z.string()).default([]),
  questions: z.array(questionTextSchema).default([]),
  assumptions: z.array(assumptionTextSchema).default([])
})

export type CaptureIdea = z.infer<typeof captureIdeaSchema>
