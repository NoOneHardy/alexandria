import * as z from 'zod'

// What a Contribution of the kind building-set-changed holds as its body.
export const buildingSetChangeSchema = z.enum([
  'attached',
  'replaced',
  'removed'
])

export type BuildingSetChange = z.infer<typeof buildingSetChangeSchema>
