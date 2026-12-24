import * as z from 'zod'

export const customBuildingSetSchema = z.object({agentName: z.string()})

export type CustomBuildingSet = z.infer<typeof customBuildingSetSchema>
