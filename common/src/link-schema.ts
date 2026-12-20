import * as z from 'zod'
import {linkRelationshipSchema} from './link-relationship-schema.ts'
import {titleSchema} from './title-schema.ts'

export const linkSchema = z.object({
  id: z.string(),
  relationship: linkRelationshipSchema,
  linkedIdea: z.object({id: z.string(), title: titleSchema})
})

export type Link = z.infer<typeof linkSchema>
