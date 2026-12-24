import * as z from 'zod'
import {customBuildingSetSchema} from './custom-building-set-schema.ts'

export const ideaBuildingSetSchema = z.object({
  customBuildingSet: customBuildingSetSchema.nullable()
})

export type IdeaBuildingSet = z.infer<typeof ideaBuildingSetSchema>
