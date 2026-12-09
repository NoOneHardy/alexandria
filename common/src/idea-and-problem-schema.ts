import * as z from 'zod'
import {ideaAndProblemPathSchema} from './idea-and-problem-path-schema.ts'
import {versionSchema} from './version-schema.ts'

export const ideaAndProblemSchema = ideaAndProblemPathSchema.extend({
  version: versionSchema
})

export type IdeaAndProblem = z.infer<typeof ideaAndProblemSchema>
