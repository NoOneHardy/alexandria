import * as z from 'zod'
import {REJECTION_REASON_MAX_LENGTH} from './rejection-reason-max-length.ts'

export const rejectionReasonSchema = z
  .string()
  .trim()
  .min(1)
  .max(REJECTION_REASON_MAX_LENGTH)
