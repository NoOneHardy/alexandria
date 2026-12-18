import * as z from 'zod'
import {buildingFormSchema} from './building-form-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {villagePositionSchema} from './village-position-schema.ts'

export const buildingSchema = z.object({
  ideaId: z.string(),
  form: buildingFormSchema,
  colourKey: ideaTypeSchema,
  position: villagePositionSchema,
  // The Core Statement on one line, the Idea Type and stage on the next.
  hoverText: z.string(),
  // The Neighbourhood's Problem, or null for the Brickyard.
  homeProblemId: z.string().nullable()
})

export type Building = z.infer<typeof buildingSchema>
