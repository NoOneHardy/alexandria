import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'

export const ideaAndQuestionPathSchema = ideaIdSchema.extend({
  questionId: z.string()
})
