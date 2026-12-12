import * as z from 'zod'
import {ideaSchema} from './idea-schema.ts'
import {problemSchema} from './problem-schema.ts'

export const problemWithLinkedIdeasSchema = problemSchema.extend({
  linkedIdeas: z.array(
    ideaSchema.pick({
      id: true,
      title: true,
      coreStatement: true,
      ideaType: true,
      stage: true
    })
  )
})

export type ProblemWithLinkedIdeas = z.infer<
  typeof problemWithLinkedIdeasSchema
>
