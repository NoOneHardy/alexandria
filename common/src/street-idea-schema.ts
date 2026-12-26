import * as z from 'zod'
import {ideaSchema} from './idea-schema.ts'

/** What a Problem's street needs of an Idea: its Building, its Title, its Problems and why it needs the person. */
export const streetIdeaSchema = ideaSchema.pick({
  id: true,
  title: true,
  ideaType: true,
  stage: true,
  shelvedFrom: true,
  scale: true,
  mergedIntoTitle: true,
  problems: true,
  missingRequirements: true,
  questions: true,
  assumptions: true,
  contributions: true
})

export type StreetIdea = z.infer<typeof streetIdeaSchema>
