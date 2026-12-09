import * as z from 'zod'
import {addAssumptionBodySchema} from './add-assumption-body-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'

export const addAssumptionSchema = ideaIdSchema.extend(
  addAssumptionBodySchema.shape
)

export type AddAssumption = z.infer<typeof addAssumptionSchema>
