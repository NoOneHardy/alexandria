import * as z from 'zod'

/** How a Link reads from one of its two Ideas: only Builds On reads differently from the other end. */
export const linkReadingSchema = z.enum([
  'builds-on',
  'built-on-by',
  'alternative-to',
  'conflicts-with'
])

export type LinkReading = z.infer<typeof linkReadingSchema>
