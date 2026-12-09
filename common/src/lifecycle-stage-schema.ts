import * as z from 'zod'

export const lifecycleStageSchema = z.enum(['spark', 'explored', 'shaped'])

export type LifecycleStage = z.infer<typeof lifecycleStageSchema>
