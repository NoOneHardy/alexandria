import * as z from 'zod'

export const villagePositionSchema = z.object({x: z.number(), z: z.number()})

export type VillagePosition = z.infer<typeof villagePositionSchema>
