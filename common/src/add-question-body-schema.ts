import * as z from 'zod'
import {questionTextSchema} from './question-text-schema.ts'
import {versionSchema} from './version-schema.ts'

export const addQuestionBodySchema = z.object({
  text: questionTextSchema,
  blocking: z.boolean().default(false),
  version: versionSchema
})

export type AddQuestionBody = z.input<typeof addQuestionBodySchema>
