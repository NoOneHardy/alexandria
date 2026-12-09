import * as z from 'zod'
import {questionTextSchema} from './question-text-schema.ts'
import {versionSchema} from './version-schema.ts'

export const editQuestionBodySchema = z.object({
  text: questionTextSchema,
  version: versionSchema
})

export type EditQuestionBody = z.input<typeof editQuestionBodySchema>
