import * as z from 'zod'
import {ideaAndQuestionPathSchema} from './idea-and-question-path-schema.ts'
import {setQuestionBlockingBodySchema} from './set-question-blocking-body-schema.ts'

export const setQuestionBlockingSchema = ideaAndQuestionPathSchema.extend(
  setQuestionBlockingBodySchema.shape
)

export type SetQuestionBlocking = z.infer<typeof setQuestionBlockingSchema>
