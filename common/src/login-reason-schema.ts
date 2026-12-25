import * as z from 'zod'
import {loginFailureReasonSchema} from './login-failure-reason-schema.ts'

export const loginReasonSchema = z.enum([
  'expired',
  'logged-out',
  ...loginFailureReasonSchema.options
])

export type LoginReason = z.infer<typeof loginReasonSchema>
