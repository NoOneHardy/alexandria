import * as z from 'zod'
import {FIRST_STEP_MAX_LENGTH} from './first-step-max-length.ts'

export const firstStepSchema = z
  .string()
  .trim()
  .min(1)
  .max(FIRST_STEP_MAX_LENGTH)
