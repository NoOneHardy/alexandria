import * as z from 'zod'

export const linkRelationshipSchema = z.enum([
  'builds-on',
  'built-on-by',
  'alternative-to',
  'conflicts-with',
  'merged-into',
  'merged-from'
])

export type LinkRelationship = z.infer<typeof linkRelationshipSchema>
