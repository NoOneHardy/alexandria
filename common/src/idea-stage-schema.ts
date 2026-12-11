import * as z from 'zod'
import {lifecycleStageSchema} from './lifecycle-stage-schema.ts'

export const ideaStageSchema = z.enum([
  ...lifecycleStageSchema.options,
  'shelved'
])

export type IdeaStage = z.infer<typeof ideaStageSchema>
