import * as z from 'zod'

export const assumptionStateSchema = z.enum([
  'untested',
  'confirmed',
  'refuted'
])

export type AssumptionState = z.infer<typeof assumptionStateSchema>
