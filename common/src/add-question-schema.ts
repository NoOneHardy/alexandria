import * as z from 'zod'
import {addQuestionBodySchema} from './add-question-body-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'

export const addQuestionSchema = ideaIdSchema.extend(
  addQuestionBodySchema.shape
)

export type AddQuestion = z.infer<typeof addQuestionSchema>
