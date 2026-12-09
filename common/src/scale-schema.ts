import * as z from 'zod'

export const scaleSchema = z.enum(['small', 'large'])

export type Scale = z.infer<typeof scaleSchema>
