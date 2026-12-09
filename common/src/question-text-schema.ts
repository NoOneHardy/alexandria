import * as z from 'zod'
import {QUESTION_TEXT_MAX_LENGTH} from './question-text-max-length.ts'

export const questionTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(QUESTION_TEXT_MAX_LENGTH)
