import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {versionBodySchema} from './version-body-schema.ts'

export const reviveIdeaSchema = ideaIdSchema.extend(versionBodySchema.shape)

export type ReviveIdea = z.infer<typeof reviveIdeaSchema>
