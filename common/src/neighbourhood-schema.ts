import * as z from 'zod'
import {titleSchema} from './title-schema.ts'
import {villagePositionSchema} from './village-position-schema.ts'

export const neighbourhoodSchema = z.object({
  problemId: z.string(),
  title: titleSchema,
  position: villagePositionSchema
})

export type Neighbourhood = z.infer<typeof neighbourhoodSchema>
