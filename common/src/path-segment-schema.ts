import * as z from 'zod'
import {villagePositionSchema} from './village-position-schema.ts'

export const pathSegmentSchema = z.object({
  from: villagePositionSchema,
  to: villagePositionSchema
})

export type PathSegment = z.infer<typeof pathSegmentSchema>
