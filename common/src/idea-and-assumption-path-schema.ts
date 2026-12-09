import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'

export const ideaAndAssumptionPathSchema = ideaIdSchema.extend({
  assumptionId: z.string()
})
