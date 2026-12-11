import * as z from 'zod'
import {firstStepSchema} from './first-step-schema.ts'
import {versionSchema} from './version-schema.ts'

export const setFirstStepBodySchema = z.object({
  firstStep: firstStepSchema,
  version: versionSchema
})

export type SetFirstStepBody = z.input<typeof setFirstStepBodySchema>
