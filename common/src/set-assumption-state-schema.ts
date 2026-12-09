import * as z from 'zod'
import {ideaAndAssumptionPathSchema} from './idea-and-assumption-path-schema.ts'
import {setAssumptionStateBodySchema} from './set-assumption-state-body-schema.ts'

export const setAssumptionStateSchema = ideaAndAssumptionPathSchema.extend(
  setAssumptionStateBodySchema.shape
)

export type SetAssumptionState = z.infer<typeof setAssumptionStateSchema>
