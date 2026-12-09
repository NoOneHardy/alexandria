import * as z from 'zod'
import {ideaAndQuestionPathSchema} from './idea-and-question-path-schema.ts'
import {versionSchema} from './version-schema.ts'

export const ideaAndQuestionSchema = ideaAndQuestionPathSchema.extend({
  version: versionSchema
})

export type IdeaAndQuestion = z.infer<typeof ideaAndQuestionSchema>
