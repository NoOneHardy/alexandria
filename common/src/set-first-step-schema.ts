import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {setFirstStepBodySchema} from './set-first-step-body-schema.ts'

export const setFirstStepSchema = ideaIdSchema.extend(
  setFirstStepBodySchema.shape
)

export type SetFirstStep = z.infer<typeof setFirstStepSchema>
