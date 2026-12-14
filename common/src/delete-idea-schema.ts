import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionSchema} from './version-schema.ts'

export const deleteIdeaSchema = ideaIdSchema.extend({
  version: versionSchema
})

export type DeleteIdea = z.infer<typeof deleteIdeaSchema>
