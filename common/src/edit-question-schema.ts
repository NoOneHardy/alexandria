import * as z from 'zod'
import {editQuestionBodySchema} from './edit-question-body-schema.ts'
import {ideaAndQuestionPathSchema} from './idea-and-question-path-schema.ts'

export const editQuestionSchema = ideaAndQuestionPathSchema.extend(
  editQuestionBodySchema.shape
)

export type EditQuestion = z.infer<typeof editQuestionSchema>
