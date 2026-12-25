import * as z from 'zod'

export const loginFailureReasonSchema = z.enum([
  'cancelled',
  'too-late',
  'other-browser',
  'github-unreachable'
])

export type LoginFailureReason = z.infer<typeof loginFailureReasonSchema>
