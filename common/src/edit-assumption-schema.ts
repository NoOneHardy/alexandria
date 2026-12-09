import * as z from 'zod'
import {editAssumptionBodySchema} from './edit-assumption-body-schema.ts'
import {ideaAndAssumptionPathSchema} from './idea-and-assumption-path-schema.ts'

export const editAssumptionSchema = ideaAndAssumptionPathSchema.extend(
  editAssumptionBodySchema.shape
)

export type EditAssumption = z.infer<typeof editAssumptionSchema>
