import * as z from 'zod'

export const buildingFormSchema = z.enum([
  'brick',
  'construction-site',
  'hut',
  'house',
  'mansion',
  'supermarket',
  'skyscraper',
  'tower-complex',
  'scenery'
])

export type BuildingForm = z.infer<typeof buildingFormSchema>
