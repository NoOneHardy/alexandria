import * as z from 'zod'
import {buildingFormSchema} from './building-form-schema.ts'
import {buildingModelHashSchema} from './building-model-hash-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {titleSchema} from './title-schema.ts'
import {villagePositionSchema} from './village-position-schema.ts'

export const buildingSchema = z.object({
  ideaId: z.string(),
  form: buildingFormSchema,
  // The Custom Building Set's model for the stage, which stands in place of the
  // form, or null without one.
  modelHash: buildingModelHashSchema.nullable(),
  shelved: z.boolean(),
  colourKey: ideaTypeSchema,
  position: villagePositionSchema,
  // Chooses the small differences between Buildings of the same form.
  variationSeed: z.uint32(),
  title: titleSchema,
  hoverDetails: z.string(),
  // The Neighbourhood's Problem, or null for the Brickyard.
  homeProblemId: z.string().nullable()
})

export type Building = z.infer<typeof buildingSchema>
