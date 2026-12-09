import * as z from 'zod'
import {PROBLEM_STATEMENT_MAX_LENGTH} from './problem-statement-max-length.ts'

export const problemStatementSchema = z
  .string()
  .trim()
  .min(1)
  .max(PROBLEM_STATEMENT_MAX_LENGTH)
