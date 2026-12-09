import * as z from 'zod'
import {problemDetailsSchema} from './problem-details-schema.ts'
import {stageRequirementSchema} from './stage-requirement-schema.ts'

export const stageMoveRefusedSchema = problemDetailsSchema.extend({
  missingRequirements: z.array(stageRequirementSchema)
})

export type StageMoveRefused = z.infer<typeof stageMoveRefusedSchema>
