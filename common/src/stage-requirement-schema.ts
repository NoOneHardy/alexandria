import * as z from 'zod'

export const stageRequirementSchema = z.enum([
  'problem',
  'scale',
  'answered-blocking-questions',
  'first-step'
])

export type StageRequirement = z.infer<typeof stageRequirementSchema>
