import * as z from 'zod'

export const lifecycleStageSchema = z.enum([
  'spark',
  'explored',
  'shaped',
  'ready'
])

export type LifecycleStage = z.infer<typeof lifecycleStageSchema>
