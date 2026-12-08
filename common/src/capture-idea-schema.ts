import * as z from 'zod'
import {ideaTypeSchema} from './idea-type-schema.ts'

export const coreStatementMaxLength = 500

const sentenceSchema = z.string().trim().min(1).max(coreStatementMaxLength)

export const captureIdeaSchema = z.object({
  coreStatement: sentenceSchema,
  ideaType: ideaTypeSchema,
  questions: z.array(sentenceSchema).default([]),
  assumptions: z.array(sentenceSchema).default([])
})

export type CaptureIdea = z.infer<typeof captureIdeaSchema>
