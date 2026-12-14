import * as z from 'zod'
import {CORE_STATEMENT_MAX_LENGTH} from './core-statement-max-length.ts'

export const coreStatementSchema = z
  .string()
  .trim()
  .min(1)
  .max(CORE_STATEMENT_MAX_LENGTH)
