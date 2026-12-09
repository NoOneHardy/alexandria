import * as z from 'zod'
import {QUESTION_ANSWER_MAX_LENGTH} from './question-answer-max-length.ts'

export const questionAnswerSchema = z
  .string()
  .trim()
  .min(1)
  .max(QUESTION_ANSWER_MAX_LENGTH)
