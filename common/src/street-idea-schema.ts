import * as z from 'zod'
import {ideaSchema} from './idea-schema.ts'

/** What a Problem's street needs of an Idea: its Building, its Title and its Problems. */
export const streetIdeaSchema = ideaSchema.pick({
  id: true,
  title: true,
  ideaType: true,
  stage: true,
  shelvedFrom: true,
  scale: true,
  mergedIntoTitle: true,
  problems: true
})

export type StreetIdea = z.infer<typeof streetIdeaSchema>
