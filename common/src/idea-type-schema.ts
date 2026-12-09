import * as z from 'zod'

export const ideaTypeSchema = z.enum([
  'software',
  'physical-product',
  'business',
  'creative-work',
  'other'
])

export type IdeaType = z.infer<typeof ideaTypeSchema>
