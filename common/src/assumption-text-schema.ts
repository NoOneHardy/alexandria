import * as z from 'zod'
import {ASSUMPTION_TEXT_MAX_LENGTH} from './assumption-text-max-length.ts'

export const assumptionTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(ASSUMPTION_TEXT_MAX_LENGTH)
