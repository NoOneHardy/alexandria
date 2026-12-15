import * as z from 'zod'
import {villagePositionSchema} from './village-position-schema.ts'

export const sceneryItemSchema = z.object({
  ideaId: z.string(),
  position: villagePositionSchema
})

export type SceneryItem = z.infer<typeof sceneryItemSchema>
