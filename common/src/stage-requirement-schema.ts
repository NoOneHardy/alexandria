import * as z from 'zod'

export const stageRequirementSchema = z.enum(['problem'])

export type StageRequirement = z.infer<typeof stageRequirementSchema>
