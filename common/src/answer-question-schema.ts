import * as z from 'zod'
import {answerQuestionBodySchema} from './answer-question-body-schema.ts'
import {ideaAndQuestionPathSchema} from './idea-and-question-path-schema.ts'

export const answerQuestionSchema = ideaAndQuestionPathSchema.extend(
  answerQuestionBodySchema.shape
)

export type AnswerQuestion = z.infer<typeof answerQuestionSchema>
