import * as z from 'zod'
import {buildingFormSchema} from './building-form-schema.ts'
import {villagePositionSchema} from './village-position-schema.ts'

export const buildingSchema = z.object({
  ideaId: z.string(),
  form: buildingFormSchema,
  position: villagePositionSchema,
  // The Neighbourhood's Problem, or null for the Brickyard.
  homeProblemId: z.string().nullable()
})

export type Building = z.infer<typeof buildingSchema>
