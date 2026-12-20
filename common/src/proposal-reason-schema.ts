import * as z from 'zod'
import {PROPOSAL_REASON_MAX_LENGTH} from './proposal-reason-max-length.ts'

export const proposalReasonSchema = z
  .string()
  .trim()
  .min(1)
  .max(PROPOSAL_REASON_MAX_LENGTH)
