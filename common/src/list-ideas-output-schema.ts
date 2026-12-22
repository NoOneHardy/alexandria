import * as z from 'zod'
import {ideaSchema} from './idea-schema.ts'

export const listIdeasOutputSchema = z.object({
  ideas: z.array(
    ideaSchema.pick({
      id: true,
      title: true,
      coreStatement: true,
      ideaType: true,
      stage: true,
      scale: true,
      firstStep: true,
      mergedIntoTitle: true,
      version: true
    })
  )
})

export type ListIdeasOutput = z.infer<typeof listIdeasOutputSchema>
