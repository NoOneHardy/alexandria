import * as z from 'zod'

export const linkTypeSchema = z.enum([
  'builds-on',
  'alternative-to',
  'conflicts-with'
])

export type LinkType = z.infer<typeof linkTypeSchema>
