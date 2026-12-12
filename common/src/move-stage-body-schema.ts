import * as z from 'zod'
import {lifecycleStageSchema} from './lifecycle-stage-schema.ts'
import {versionSchema} from './version-schema.ts'

export const moveStageBodySchema = z.object({
  stage: lifecycleStageSchema.exclude(['graduated']),
  version: versionSchema
})
