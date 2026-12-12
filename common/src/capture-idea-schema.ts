import * as z from 'zod'
import {assumptionTextSchema} from './assumption-text-schema.ts'
import {CORE_STATEMENT_MAX_LENGTH} from './core-statement-max-length.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {questionTextSchema} from './question-text-schema.ts'
import {titleSchema} from './title-schema.ts'

const sentenceSchema = z.string().trim().min(1).max(CORE_STATEMENT_MAX_LENGTH)

export const captureIdeaSchema = z.object({
  title: titleSchema,
  coreStatement: sentenceSchema,
  ideaType: ideaTypeSchema,
  problemIds: z.array(z.string()).default([]),
  questions: z.array(questionTextSchema).default([]),
  assumptions: z.array(assumptionTextSchema).default([])
})

export type CaptureIdea = z.infer<typeof captureIdeaSchema>
