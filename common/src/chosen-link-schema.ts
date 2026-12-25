import * as z from 'zod'
import {linkSchema} from './link-schema.ts'
import {linkTypeSchema} from './link-type-schema.ts'

/** A Link from a new Idea, chosen before that Idea is captured. */
export const chosenLinkSchema = z.object({
  type: linkTypeSchema,
  linkedIdea: linkSchema.shape.linkedIdea
})

export type ChosenLink = z.infer<typeof chosenLinkSchema>
