import * as z from 'zod'
import {questionAnswerSchema} from './question-answer-schema.ts'
import {versionSchema} from './version-schema.ts'

export const answerQuestionBodySchema = z.object({
  answer: questionAnswerSchema,
  version: versionSchema
})

export type AnswerQuestionBody = z.input<typeof answerQuestionBodySchema>
