import * as z from 'zod'

export const lifecycleStageSchema = z.enum([
  'spark',
  'explored',
  'shaped',
  'ready',
  'graduated'
])

export type LifecycleStage = z.infer<typeof lifecycleStageSchema>
