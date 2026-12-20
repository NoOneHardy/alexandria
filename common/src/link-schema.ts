import * as z from 'zod'
import {linkReadingSchema} from './link-reading-schema.ts'
import {titleSchema} from './title-schema.ts'

export const linkSchema = z.object({
  id: z.string(),
  reading: linkReadingSchema,
  linkedIdea: z.object({id: z.string(), title: titleSchema})
})

export type Link = z.infer<typeof linkSchema>
