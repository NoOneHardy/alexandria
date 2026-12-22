import * as z from 'zod'
import {buildingSchema} from './building-schema.ts'
import {neighbourhoodSchema} from './neighbourhood-schema.ts'
import {pathSegmentSchema} from './path-segment-schema.ts'
import {roadStageSchema} from './road-stage-schema.ts'
import {sceneryItemSchema} from './scenery-item-schema.ts'

export const villagePlanSchema = z.object({
  neighbourhoods: z.array(neighbourhoodSchema),
  buildings: z.array(buildingSchema),
  scenery: z.array(sceneryItemSchema),
  paths: z.array(pathSegmentSchema),
  roadStage: roadStageSchema
})

export type VillagePlan = z.infer<typeof villagePlanSchema>
